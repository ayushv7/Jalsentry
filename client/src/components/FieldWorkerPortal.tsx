import React, { useState } from 'react';
import {
  IncidentCluster,
  FieldWorker,
  WaterSource,
} from '../types';
import { api } from '../services/api';
import { useToast } from './Toast';
import {
  Wrench,
  CheckCircle2,
  Clock,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  Calculator,
  ChevronRight,
  X,
  MapPin,
  Navigation,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface FieldWorkerPortalProps {
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  sources: WaterSource[];
  onIncidentUpdated: () => void;
  isOffline: boolean;
  currentUserId?: string;
  currentUserWorkerId?: string;
}

export const FieldWorkerPortal: React.FC<FieldWorkerPortalProps> = ({
  clusters,
  workers,
  sources,
  onIncidentUpdated,
  isOffline,
  currentUserWorkerId,
}) => {
  const toast = useToast();

  // Authoritative worker selection
  const defaultWorkerId = currentUserWorkerId || (workers[1] ? workers[1].id : workers[0]?.id || 'FW-102');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(defaultWorkerId);
  
  const currentWorker = workers.find((w) => w.id === selectedWorkerId) || workers[0] || {
    id: 'FW-102',
    name: 'Sunita Meena',
    phone: '+91 94140 88291',
    role: 'Field Inspector',
    currentLocation: { latitude: 26.822, longitude: 75.545 },
    activeIncidents: 1,
    status: 'available',
    skills: ['ftk_testing', 'chlorination', 'source_sanitation'],
  };

  // Filter tasks assigned to this worker or unassigned
  const myTasks = clusters.filter(
    (c) => c.assignedWorkerId === currentWorker.id
  );
  const displayTasks = myTasks.length > 0 ? myTasks : clusters;

  const [selectedClusterId, setSelectedClusterId] = useState<string>(
    displayTasks[0]?.id || 'CLUST-2026-01'
  );

  const activeCluster = clusters.find((c) => c.id === selectedClusterId) || displayTasks[0];
  const matchedSource = sources.find((s) => s.id === activeCluster?.sourceId);

  // Digital FTK Test Parameters State
  const [ph, setPh] = useState<number>(8.8);
  const [turbidity, setTurbidity] = useState<number>(6.5);
  const [tds, setTds] = useState<number>(450);
  const [chlorine, setChlorine] = useState<number>(0.0);
  const [coliform, setColiform] = useState<'Positive' | 'Negative'>('Positive');
  const [nitrate, setNitrate] = useState<number>(24);
  const [fluoride, setFluoride] = useState<number>(0.8);

  // Remedy & Action State
  const [remedyType, setRemedyType] = useState<
    'shock_chlorination' | 'pipeline_repair' | 'pump_replacement' | 'valve_servicing' | 'source_isolation'
  >('shock_chlorination');
  const [actionNotes, setActionNotes] = useState<string>(
    'Administered 2.5 kg bleaching powder shock chlorination dose and clamped damaged PVC intake section.'
  );
  const [postPh, setPostPh] = useState<number>(7.4);
  const [postChlorine, setPostChlorine] = useState<number>(0.5);
  const [postTurbidity, setPostTurbidity] = useState<number>(1.1);
  const [postColiform, setPostColiform] = useState<'Positive' | 'Negative'>('Negative');
  const [repairPhotoUrl] = useState<string>(
    'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop'
  );

  // Bleaching Powder Calculator
  const [tankCapacityLiters, setTankCapacityLiters] = useState<number>(10000);
  const recommendedBleachGrams = Math.round((tankCapacityLiters * 2.5) / 1000 * 4); // ~10 ppm shock chlorination

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionSuccess, setActionSuccess] = useState<boolean>(false);
  const [activeWorkerTab, setActiveWorkerTab] = useState<'ftk_test' | 'remedy'>('ftk_test');
  const [isDosingModalOpen, setIsDosingModalOpen] = useState<boolean>(false);
  const [isAcknowledging, setIsAcknowledging] = useState<boolean>(false);
  const [isStartingProgress, setIsStartingProgress] = useState<boolean>(false);

  // Colorimetric Reagent Fluid Colors
  const getPhColor = (val: number) => {
    if (val < 6.0) return '#ef4444';
    if (val < 6.5) return '#f97316';
    if (val <= 7.5) return '#10b981';
    if (val <= 8.5) return '#06b6d4';
    return '#9333ea';
  };

  const getChlorineColor = (val: number) => {
    if (val < 0.1) return 'rgba(235, 238, 245, 0.5)';
    if (val <= 0.5) return '#eab308';
    return '#ea580c';
  };

  const getColiformColor = (status: 'Positive' | 'Negative') => {
    return status === 'Positive' ? '#17191F' : '#d97706';
  };

  // Instant BIS 10500 Evaluation
  const violations: string[] = [];
  if (ph < 6.5 || ph > 8.5) violations.push(`pH ${ph} outside BIS 6.5 - 8.5`);
  if (turbidity > 5.0) violations.push(`Turbidity ${turbidity} NTU > 5 NTU limit`);
  if (chlorine < 0.2) violations.push(`Residual Chlorine ${chlorine} mg/L < 0.2 mg/L limit`);
  if (coliform === 'Positive') violations.push('Bacteriological Coliform / H2S Positive');
  if (nitrate > 45) violations.push(`Nitrate ${nitrate} mg/L > 45 mg/L`);
  if (fluoride > 1.5) violations.push(`Fluoride ${fluoride} mg/L > 1.5 mg/L`);

  const initialVerdict =
    coliform === 'Positive'
      ? 'BIOHAZARD_CONTAMINATED'
      : violations.length > 0
      ? 'REQUIRES_TREATMENT'
      : 'POTABLE_SAFE';

  // Lifecycle Action: Acknowledge Work Order
  const handleAcknowledge = async () => {
    if (!activeCluster) return;
    setIsAcknowledging(true);
    try {
      await api.acknowledgeCluster(activeCluster.id, currentWorker.id);
      toast.success(
        `Work order ${activeCluster.id} acknowledged by ${currentWorker.name}. En route status logged.`,
        'Order Acknowledged'
      );
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Failed to acknowledge order', 'Action Failed');
    } finally {
      setIsAcknowledging(false);
    }
  };

  // Lifecycle Action: Arrive On-Site & Start Progress
  const handleStartProgress = async () => {
    if (!activeCluster) return;
    setIsStartingProgress(true);
    try {
      await api.startClusterProgress(activeCluster.id, currentWorker.id);
      toast.info(
        `Arrival logged on-site at ${activeCluster.sourceName}. FTK test parameters unlocked.`,
        'On-Site Inspection Started'
      );
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Failed to start inspection', 'Action Failed');
    } finally {
      setIsStartingProgress(false);
    }
  };

  // Handle Resolution Submit
  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCluster) return;

    setIsSubmitting(true);
    try {
      await api.submitFieldResolution(activeCluster.id, {
        workerId: currentWorker.id,
        workerName: currentWorker.name,
        initialFTK: {
          ph,
          turbidity,
          tds,
          residualChlorine: chlorine,
          coliformH2S: coliform,
          nitrate,
          fluoride,
        },
        actionTaken: actionNotes,
        remedyType,
        repairProofPhotoUrl: repairPhotoUrl,
        postRepairFTK: {
          ph: postPh,
          turbidity: postTurbidity,
          tds: 380,
          residualChlorine: postChlorine,
          coliformH2S: postColiform,
          nitrate: 20,
          fluoride: 0.8,
        },
        notes: `Field verification logged by ${currentWorker.name} (${currentWorker.id}). Post-repair chlorine: ${postChlorine} mg/L. Ready for certified closure.`,
      });

      try {
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.55 } });
      } catch {}

      toast.success(
        'Chemical FTK parameters, chlorination log, and potability proof submitted to District Authority.',
        'Field Work Certified'
      );
      setActionSuccess(true);
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit field data', 'Submission Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 animate-fade-in">
      {/* ── Sleek Operator Toolbar (Saves 80px vertical space) ───────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6E8ED]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3157D5]/10 text-[#3157D5] font-bold text-xs flex items-center justify-center shrink-0">
            {currentWorker.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#17191F]">
                {currentWorker.name}
              </h2>
              <span className="font-mono text-[11px] font-semibold px-1.5 py-0.2 rounded bg-[#F1F3F7] text-[#3157D5]">
                {currentWorker.id}
              </span>
              <span className="text-[11px] text-[#16845B] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16845B]"></span>
                {currentWorker.status === 'busy' ? 'On Site' : 'On Duty'}
              </span>
            </div>
            <p className="text-[11px] text-[#687080]">
              {currentWorker.role} • {currentWorker.panchayat || 'Bagru Rural'} • Tel: {currentWorker.phone}
            </p>
          </div>
        </div>

        {/* Worker Switcher Pills */}
        <div className="flex items-center gap-1 bg-[#F1F3F7] p-0.5 rounded-lg h-8 self-start sm:self-auto">
          <span className="text-[11px] text-[#8C93A0] font-mono px-2 hidden md:inline">Technician:</span>
          {workers.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                setSelectedWorkerId(w.id);
                setActionSuccess(false);
              }}
              className={`px-2.5 h-7 rounded-md text-xs font-medium transition-all ${
                selectedWorkerId === w.id
                  ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                  : 'text-[#687080] hover:text-[#17191F]'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Work Order Dispatch Queue (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#687080] px-0.5">
            <span className="font-semibold text-[#17191F] flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-[#3157D5]" />
              <span>Assigned Work Orders</span>
            </span>
            <span className="font-mono text-[11px] text-[#8C93A0]">{displayTasks.length} active</span>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
            {displayTasks.map((cluster) => {
              const isSelected = cluster.id === activeCluster?.id;
              const isClosed = cluster.status === 'verified_closed';
              const isAssignedToMe = cluster.assignedWorkerId === currentWorker.id;

              return (
                <div
                  key={cluster.id}
                  onClick={() => {
                    setSelectedClusterId(cluster.id);
                    setActionSuccess(false);
                  }}
                  className={`p-3.5 rounded-xl text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-white ring-2 ring-[#3157D5] shadow-xs'
                      : isClosed
                      ? 'surface-card opacity-60'
                      : 'surface-card hover:bg-[#F8F9FB]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#3157D5]">{cluster.id}</span>
                      {isAssignedToMe && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-[#3157D5]/10 text-[#3157D5] font-semibold">
                          Assigned
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        cluster.riskLevel === 'CRITICAL'
                          ? 'bg-[#FDE8E9] text-[#C53B42]'
                          : 'bg-[#FEF7EC] text-[#B7791F]'
                      }`}
                    >
                      {cluster.riskLevel} ({cluster.riskScore})
                    </span>
                  </div>

                  <h4 className="font-bold text-xs text-[#17191F] truncate">{cluster.sourceName}</h4>
                  <p className="text-[11px] text-[#687080] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#8C93A0]" />
                    <span>{cluster.reportsCount} complaints clustered</span>
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#E6E8ED]/50 text-[11px] font-mono">
                    <span className="text-[#687080] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#B7791F]" />
                      SLA: {cluster.slaHours}h
                    </span>
                    <span
                      className={`font-semibold capitalize text-[10px] px-1.5 py-0.2 rounded ${
                        cluster.status === 'verified_closed'
                          ? 'bg-[#EBF7F2] text-[#16845B]'
                          : cluster.status === 'repaired'
                          ? 'bg-[#F4F6FC] text-[#3157D5]'
                          : cluster.status === 'in_progress'
                          ? 'bg-[#F5F3FF] text-[#7C3AED]'
                          : cluster.status === 'acknowledged'
                          ? 'bg-[#EFF6FF] text-[#2563EB]'
                          : 'bg-[#FEF7EC] text-[#B7791F]'
                      }`}
                    >
                      {cluster.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chlorination Dosing Calculator Quick Trigger */}
          <button
            type="button"
            onClick={() => setIsDosingModalOpen(true)}
            className="w-full p-3 rounded-xl surface-card hover:bg-[#F8F9FB] text-left flex items-center justify-between text-xs transition-all shadow-xs cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#3157D5]/10 text-[#3157D5] flex items-center justify-center">
                <Calculator className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="font-semibold text-xs text-[#17191F]">Dosing Calculator</p>
                <p className="text-[10px] text-[#687080]">CPHEEO rural shock chlorination</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8C93A0] group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Right Column: Active Task & FTK Lab (8 cols) */}
        <div className="lg:col-span-8">
          {activeCluster ? (
            <div className="surface-card rounded-xl p-5 space-y-5">
              {/* Incident Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E6E8ED]">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-[#3157D5]">{activeCluster.id}</span>
                    <span className="text-[#CCD0D8]">|</span>
                    <span className="text-[#687080]">Asset: {activeCluster.sourceId}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#17191F] mt-1">
                    {activeCluster.sourceName}
                  </h3>
                  <p className="text-xs text-[#687080] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#3157D5]" />
                    <span>{matchedSource?.location.address || 'Gram Panchayat Bagru Rural Ward 4'}</span>
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase ${
                      activeCluster.status === 'verified_closed'
                        ? 'bg-[#EBF7F2] text-[#16845B]'
                        : activeCluster.status === 'repaired'
                        ? 'bg-[#F4F6FC] text-[#3157D5]'
                        : activeCluster.status === 'in_progress'
                        ? 'bg-[#F5F3FF] text-[#7C3AED]'
                        : activeCluster.status === 'acknowledged'
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'bg-[#FEF7EC] text-[#B7791F]'
                    }`}
                  >
                    {activeCluster.status.replace('_', ' ')}
                  </span>
                  <div className="text-xs font-mono text-[#C53B42] font-bold mt-1">
                    Risk Score: {activeCluster.riskScore}/100
                  </div>
                </div>
              </div>

              {/* ── Obvious Next Action Hero (Clear Priority) ────────────────── */}
              {activeCluster.status === 'assigned' && (
                <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#1E40AF]">
                      Work Order Dispatched to You
                    </p>
                    <p className="text-[11px] text-[#3B82F6] mt-0.5">
                      Confirm receipt to log transit timestamp and notify District Command.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isAcknowledging}
                    onClick={handleAcknowledge}
                    className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50 shrink-0"
                  >
                    {isAcknowledging ? 'Acknowledging…' : 'Acknowledge Order & Mark En Route'}
                  </button>
                </div>
              )}

              {activeCluster.status === 'acknowledged' && (
                <div className="p-3.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#6D28D9]">
                      Personnel In Transit to Site
                    </p>
                    <p className="text-[11px] text-[#7C3AED] mt-0.5">
                      Once at the water point, log arrival to unlock the FTK chemical reagent lab.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isStartingProgress}
                    onClick={handleStartProgress}
                    className="h-9 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50 shrink-0"
                  >
                    {isStartingProgress ? 'Logging Arrival…' : 'Mark Arrived & Begin FTK Test'}
                  </button>
                </div>
              )}

              {activeCluster.status === 'repaired' && (
                <div className="p-3.5 rounded-xl bg-[#EBF7F2] border border-[#A7F3D0] flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-[#16845B] shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold text-[#16845B]">Field Resolution Submitted: </span>
                    <span className="text-[#16845B]/80">Awaiting certified sign-off by District Executive Engineer.</span>
                  </div>
                </div>
              )}

              {/* Citizen Evidence & Context Summary */}
              <div className="surface-subtle rounded-xl p-3.5 text-xs grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <span className="text-[10px] text-[#8C93A0] uppercase font-mono block">Dominant Issue</span>
                  <span className="font-semibold text-[#17191F] mt-0.5 block truncate">
                    {activeCluster.issuesSummary?.join(', ').replace(/_/g, ' ') || 'Turbidity & Odor'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#8C93A0] uppercase font-mono block">Water Source Type</span>
                  <span className="font-semibold text-[#17191F] mt-0.5 block">
                    {matchedSource?.type?.toUpperCase() || 'BOREWELL'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#8C93A0] uppercase font-mono block">Beneficiaries</span>
                  <span className="font-semibold text-[#3157D5] mt-0.5 block font-mono">
                    ~{matchedSource?.populationServed || 450} Citizens
                  </span>
                </div>
              </div>

              {actionSuccess ? (
                <div className="p-6 surface-subtle rounded-xl text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#EBF7F2] text-[#16845B] flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#17191F]">Field FTK Certification Transmitted!</h4>
                  <p className="text-xs text-[#687080] max-w-md mx-auto">
                    Chemical testing values, chlorination dosages, post-repair potability verification, and photo proof signed off.
                  </p>
                  <button
                    onClick={() => setActionSuccess(false)}
                    className="mt-2 px-3 py-1.5 bg-white text-[#17191F] rounded-lg text-xs font-semibold shadow-xs hover:bg-[#F9FAFB] transition-colors"
                  >
                    Modify Field Data
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResolveSubmit} className="space-y-4">
                  {/* Step Tabs for Field Worker */}
                  <div className="flex items-center gap-1 bg-[#F1F3F7] p-0.5 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('ftk_test')}
                      className={`flex-1 h-8 rounded-md font-medium transition-all ${
                        activeWorkerTab === 'ftk_test'
                          ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                          : 'text-[#687080] hover:text-[#17191F]'
                      }`}
                    >
                      1. Field Chemical FTK Test
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('remedy')}
                      className={`flex-1 h-8 rounded-md font-medium transition-all ${
                        activeWorkerTab === 'remedy'
                          ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                          : 'text-[#687080] hover:text-[#17191F]'
                      }`}
                    >
                      2. Corrective Remediation & Re-Test
                    </button>
                  </div>

                  {/* Section 1: Chemical FTK Test */}
                  {activeWorkerTab === 'ftk_test' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Interactive Colorimetric Vials Visualization */}
                      <div className="surface-subtle rounded-xl p-4 grid grid-cols-3 gap-3 text-center">
                        {/* pH Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-1.5">
                            <div
                              className="test-tube-fluid"
                              style={{
                                height: '75%',
                                backgroundColor: getPhColor(ph),
                              }}
                            >
                              <div
                                className="test-tube-meniscus"
                                style={{ backgroundColor: getPhColor(ph) }}
                              ></div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-[#687080]">pH VIAL</span>
                          <span className="text-xs font-mono font-bold text-[#17191F]">{ph}</span>
                        </div>

                        {/* Chlorine Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-1.5">
                            <div
                              className="test-tube-fluid"
                              style={{
                                height: chlorine > 0 ? '70%' : '15%',
                                backgroundColor: getChlorineColor(chlorine),
                              }}
                            >
                              <div
                                className="test-tube-meniscus"
                                style={{ backgroundColor: getChlorineColor(chlorine) }}
                              ></div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-[#687080]">CHLORINE</span>
                          <span className="text-xs font-mono font-bold text-[#17191F]">{chlorine} mg/L</span>
                        </div>

                        {/* Coliform H2S Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-1.5">
                            <div
                              className="test-tube-fluid"
                              style={{
                                height: '80%',
                                backgroundColor: getColiformColor(coliform),
                              }}
                            >
                              <div
                                className="test-tube-meniscus"
                                style={{ backgroundColor: getColiformColor(coliform) }}
                              ></div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-[#687080]">H2S BACTERIA</span>
                          <span
                            className={`text-xs font-mono font-bold ${
                              coliform === 'Positive' ? 'text-[#C53B42]' : 'text-[#16845B]'
                            }`}
                          >
                            {coliform}
                          </span>
                        </div>
                      </div>

                      {/* Numeric Parameter Inputs (4px/8px rhythm) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 surface-subtle p-3.5 rounded-xl font-mono text-xs">
                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">pH (6.5-8.5)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="14"
                            value={ph}
                            onChange={(e) => setPh(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Turbidity (&lt;5 NTU)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={turbidity}
                            onChange={(e) => setTurbidity(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Free Cl (&gt;0.2 mg/L)</label>
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            value={chlorine}
                            onChange={(e) => setChlorine(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Coliform Vial</label>
                          <select
                            value={coliform}
                            onChange={(e) => setColiform(e.target.value as any)}
                            className={`w-full rounded-lg px-2 py-1.5 font-bold border-0 focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none ${
                              coliform === 'Positive'
                                ? 'bg-[#FDE8E9] text-[#C53B42]'
                                : 'bg-[#EBF7F2] text-[#16845B]'
                            }`}
                          >
                            <option value="Positive">POSITIVE</option>
                            <option value="Negative">NEGATIVE</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">TDS (&lt;500 mg/L)</label>
                          <input
                            type="number"
                            value={tds}
                            onChange={(e) => setTds(parseInt(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Nitrate (&lt;45 mg/L)</label>
                          <input
                            type="number"
                            value={nitrate}
                            onChange={(e) => setNitrate(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Fluoride (&lt;1.5 mg/L)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={fluoride}
                            onChange={(e) => setFluoride(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white rounded-lg px-2.5 py-1.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">BIS Verdict</label>
                          <div
                            className={`text-center py-1.5 rounded-lg text-[10px] font-bold uppercase ${
                              initialVerdict === 'POTABLE_SAFE'
                                ? 'bg-[#EBF7F2] text-[#16845B]'
                                : initialVerdict === 'REQUIRES_TREATMENT'
                                ? 'bg-[#FEF7EC] text-[#B7791F]'
                                : 'bg-[#FDE8E9] text-[#C53B42]'
                            }`}
                          >
                            {initialVerdict.replace('_', ' ')}
                          </div>
                        </div>
                      </div>

                      {violations.length > 0 && (
                        <div className="p-3 bg-[#FDE8E9] rounded-xl text-xs text-[#C53B42] space-y-1">
                          <span className="font-bold block">BIS 10500 Non-Compliance Flags:</span>
                          {violations.map((v, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <span className="text-[#C53B42]">•</span>
                              <span>{v}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end pt-2 border-t border-[#E6E8ED]">
                        <button
                          type="button"
                          onClick={() => setActiveWorkerTab('remedy')}
                          className="h-9 px-4 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors shadow-xs"
                        >
                          <span>Next: Remediation & Chlorination</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Section 2: Remediation & Post-Repair Re-Test */}
                  {activeWorkerTab === 'remedy' && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="space-y-3 surface-subtle p-4 rounded-xl">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#17191F] text-xs">
                            Corrective Maintenance Action
                          </h4>
                          <button
                            type="button"
                            onClick={() => setIsDosingModalOpen(true)}
                            className="text-xs text-[#3157D5] hover:underline flex items-center gap-1 font-mono font-semibold"
                          >
                            <Calculator className="w-3.5 h-3.5" />
                            <span>Dosing Calculator</span>
                          </button>
                        </div>

                        <div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            {[
                              { id: 'shock_chlorination', label: 'Shock Bleach' },
                              { id: 'pipeline_repair', label: 'Pipe Joint Welding' },
                              { id: 'pump_replacement', label: 'Pump Valve Replacement' },
                              { id: 'valve_servicing', label: 'De-silting Flush' },
                              { id: 'source_isolation', label: 'Source Advisory Isolation' },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setRemedyType(cat.id as any)}
                                className={`p-2 rounded-lg text-xs font-medium text-left transition-all ${
                                  remedyType === cat.id
                                    ? 'bg-[#F4F6FC] text-[#3157D5] ring-2 ring-[#3157D5] font-semibold'
                                    : 'bg-white text-[#687080] hover:bg-[#F1F3F7]'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#687080] mb-1">
                            Action Notes:
                          </label>
                          <textarea
                            rows={2}
                            value={actionNotes}
                            onChange={(e) => setActionNotes(e.target.value)}
                            className="w-full bg-white rounded-lg p-2.5 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                          />
                        </div>

                        {/* Post-Repair Chemical Values */}
                        <div className="pt-2 border-t border-[#E6E8ED]">
                          <label className="block text-xs font-bold text-[#16845B] mb-1.5">
                            Post-Repair FTK Re-Test (Mandatory for Certified Sign-Off):
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post pH</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postPh}
                                onChange={(e) => setPostPh(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white rounded-md px-2.5 py-1 text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Turbidity</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postTurbidity}
                                onChange={(e) => setPostTurbidity(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white rounded-md px-2.5 py-1 text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Chlorine</span>
                              <input
                                type="number"
                                step="0.05"
                                value={postChlorine}
                                onChange={(e) => setPostChlorine(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white rounded-md px-2.5 py-1 text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Coliform</span>
                              <select
                                value={postColiform}
                                onChange={(e) => setPostColiform(e.target.value as any)}
                                className="w-full bg-white rounded-md px-2 py-1 text-[#16845B] font-bold border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                              >
                                <option value="Negative">NEGATIVE (Safe)</option>
                                <option value="Positive">POSITIVE</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-[#E6E8ED]">
                        <button
                          type="button"
                          onClick={() => setActiveWorkerTab('ftk_test')}
                          className="h-9 px-3 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
                        >
                          ← Back to FTK
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="flex-1 h-9 rounded-lg bg-[#3157D5] hover:bg-[#2545B0] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
                        >
                          {isSubmitting ? (
                            <span>Submitting Certification…</span>
                          ) : (
                            <>
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Submit Field FTK & Request Sign-Off</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          ) : (
            <div className="surface-card rounded-xl p-8 text-center text-[#687080] text-xs">
              Select an assigned incident cluster to record Field Test Kit values.
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Chlorination Dosing Calculator */}
      {isDosingModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-3.5 text-[#17191F]">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#3157D5]" />
                <h4 className="font-bold text-xs uppercase tracking-wider">
                  Chlorination Dosing Helper
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="text-[#687080] hover:text-[#17191F] p-1 rounded-md hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-mono text-[#687080] mb-1">
                  Reservoir / Well Capacity (Liters)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={tankCapacityLiters}
                  onChange={(e) => setTankCapacityLiters(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs font-mono border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                />
              </div>

              <div className="surface-subtle rounded-lg p-3 flex items-center justify-between">
                <span className="text-[#687080] text-xs">Recommended Bleach (33% Cl):</span>
                <span className="font-mono font-bold text-base text-[#3157D5]">
                  {recommendedBleachGrams} grams
                </span>
              </div>

              <p className="text-[10px] text-[#687080] italic">
                *Based on CPHEEO rural drinking water guidelines (10 mg/L shock dose for disinfection).
              </p>

              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="w-full h-9 bg-[#3157D5] hover:bg-[#2545B0] text-white font-semibold text-xs rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
