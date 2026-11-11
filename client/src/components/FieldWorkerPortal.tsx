import React, { useState } from 'react';
import {
  IncidentCluster,
  FieldWorker,
  WaterSource,
} from '../types';
import { api } from '../services/api';
import {
  Wrench,
  CheckCircle2,
  Clock,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  AlertTriangle,
  Beaker,
  Sparkles,
  Calculator,
  ChevronRight,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface FieldWorkerPortalProps {
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  sources: WaterSource[];
  onIncidentUpdated: () => void;
  isOffline: boolean;
}

export const FieldWorkerPortal: React.FC<FieldWorkerPortalProps> = ({
  clusters,
  workers,
  sources,
  onIncidentUpdated,
}) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('FW-102'); // Sunita Meena
  const currentWorker = workers.find((w) => w.id === selectedWorkerId) || workers[0];

  const activeTasks = clusters.filter(
    (c) =>
      c.status !== 'verified_closed' &&
      (c.assignedWorkerId === selectedWorkerId || !c.assignedWorkerId)
  );

  const [selectedClusterId, setSelectedClusterId] = useState<string>(
    activeTasks[0]?.id || 'CLUST-2026-01'
  );

  const activeCluster = clusters.find((c) => c.id === selectedClusterId);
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
  const [repairPhotoUrl, setRepairPhotoUrl] = useState<string>(
    'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop'
  );

  // Bleaching Powder Calculator
  const [tankCapacityLiters, setTankCapacityLiters] = useState<number>(10000);
  const recommendedBleachGrams = Math.round((tankCapacityLiters * 2.5) / 1000 * 4); // ~10 ppm shock chlorination

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionSuccess, setActionSuccess] = useState<boolean>(false);
  const [activeWorkerTab, setActiveWorkerTab] = useState<'ftk_test' | 'remedy'>('ftk_test');
  const [isDosingModalOpen, setIsDosingModalOpen] = useState<boolean>(false);

  // Dynamic Colorimetric Reagent Fluid Colors
  const getPhColor = (val: number) => {
    if (val < 6.0) return '#ef4444'; // Red acidic
    if (val < 6.5) return '#f97316'; // Orange
    if (val <= 7.5) return '#10b981'; // Green neutral safe
    if (val <= 8.5) return '#06b6d4'; // Cyan-teal
    return '#9333ea'; // Purple alkaline
  };

  const getChlorineColor = (val: number) => {
    if (val < 0.1) return 'rgba(255, 255, 255, 0.1)'; // Clear water
    if (val <= 0.5) return '#eab308'; // Optimal yellow orthotolidine
    return '#ea580c'; // Heavy orange
  };

  const getColiformColor = (status: 'Positive' | 'Negative') => {
    return status === 'Positive' ? '#090d16' : '#d97706'; // Black iron sulfide precipitate vs golden broth
  };

  // Instant BIS 10500 Evaluation
  const violations: string[] = [];
  if (ph < 6.5 || ph > 8.5) violations.push(`pH ${ph} outside BIS 6.5 - 8.5 standard`);
  if (turbidity > 5.0) violations.push(`Turbidity ${turbidity} NTU exceeds limit (max 5 NTU)`);
  if (chlorine < 0.2) violations.push(`Residual Chlorine ${chlorine} mg/L below disinfection threshold (0.2 mg/L)`);
  if (coliform === 'Positive') violations.push('Bacteriological Coliform / H2S Positive (Biohazard Contamination)');
  if (nitrate > 45) violations.push(`Nitrate ${nitrate} mg/L exceeds standard`);
  if (fluoride > 1.5) violations.push(`Fluoride ${fluoride} mg/L exceeds standard`);

  const initialVerdict =
    coliform === 'Positive'
      ? 'BIOHAZARD_CONTAMINATED'
      : violations.length > 0
      ? 'REQUIRES_TREATMENT'
      : 'POTABLE_SAFE';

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
        notes: `Field verification logged by ${currentWorker.name}. Post-repair chlorine: ${postChlorine} mg/L. Ready for certified closure.`,
      });

      try {
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.55 } });
      } catch {}

      setActionSuccess(true);
      onIncidentUpdated();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E8ED] pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#17191F] tracking-tight">
              Field Worker FTK Testing & Resolution Portal
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FEF7EC] text-[#B7791F] border border-[#F7E0B8] font-semibold">
              BIS 10500 : 2012
            </span>
          </div>
          <p className="text-xs text-[#687080] mt-0.5">
            Gram Panchayat Jal Sahayak field testing, digital reagent verification, and corrective maintenance logs.
          </p>
        </div>

        {/* Worker Switcher */}
        <div className="flex items-center gap-1 bg-[#F1F3F7] border border-[#E6E8ED] p-1 rounded-lg">
          <span className="text-xs text-[#687080] font-mono pl-1 pr-1">Worker:</span>
          {workers.map((w) => (
            <button
              key={w.id}
              onClick={() => setSelectedWorkerId(w.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                selectedWorkerId === w.id
                  ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                  : 'text-[#687080] hover:text-[#17191F]'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Work Order Dispatch Queue (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E6E8ED] rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 border-b border-[#E6E8ED] pb-2.5">
              <h3 className="font-bold text-xs text-[#17191F] flex items-center gap-1.5 uppercase tracking-wider">
                <Wrench className="w-3.5 h-3.5 text-[#3157D5]" />
                <span>Field Dispatch Orders</span>
              </h3>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-[#F8F9FB] text-[#687080] border border-[#E6E8ED]">
                {activeTasks.length} Pending
              </span>
            </div>

            <div className="space-y-2">
              {clusters.map((cluster) => {
                const isSelected = cluster.id === selectedClusterId;
                const isClosed = cluster.status === 'verified_closed';
                const isRepaired = cluster.status === 'repaired';

                return (
                  <div
                    key={cluster.id}
                    onClick={() => {
                      setSelectedClusterId(cluster.id);
                      setActionSuccess(false);
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#F4F6FC] border-[#3157D5] ring-1 ring-[#3157D5]'
                        : isClosed
                        ? 'bg-[#F8F9FB] border-[#E6E8ED] opacity-60'
                        : 'bg-white border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 font-mono">
                      <span className="font-bold text-[#3157D5]">{cluster.id}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase border ${
                          cluster.riskLevel === 'CRITICAL'
                            ? 'bg-[#FDE8E9] text-[#C53B42] border-[#F5C2C4]'
                            : 'bg-[#FEF7EC] text-[#B7791F] border-[#F7E0B8]'
                        }`}
                      >
                        {cluster.riskLevel} ({cluster.riskScore})
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-[#17191F] truncate">{cluster.sourceName}</h4>
                    <p className="text-[11px] text-[#687080] mt-0.5">
                      {cluster.reportsCount} citizen complaints clustered
                    </p>

                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#E6E8ED] text-[11px] font-mono">
                      <span className="text-[#687080] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#B7791F]" />
                        SLA: {cluster.slaHours}h
                      </span>
                      <span
                        className={`font-semibold capitalize ${
                          isClosed ? 'text-[#16845B]' : isRepaired ? 'text-[#3157D5]' : 'text-[#B7791F]'
                        }`}
                      >
                        {cluster.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chlorination Dosing Calculator Trigger */}
          <button
            type="button"
            onClick={() => setIsDosingModalOpen(true)}
            className="w-full p-3 rounded-xl bg-white border border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] text-left flex items-center justify-between text-xs transition-colors shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#F1F3F7] text-[#3157D5] flex items-center justify-center">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-[#17191F]">Chlorination Dosing Helper</p>
                <p className="text-[11px] text-[#687080]">Calculate shock bleach dose</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8C93A0]" />
          </button>
        </div>

        {/* Right Column: Interactive FTK Laboratory Reagents & Remedy Form (8 cols) */}
        <div className="lg:col-span-8">
          {activeCluster ? (
            <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 space-y-4 shadow-sm">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E8ED] pb-3">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-[#B7791F]">Order: {activeCluster.id}</span>
                    <span className="text-[#CCD0D8]">|</span>
                    <span className="text-[#3157D5]">Source: {activeCluster.sourceId}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#17191F] mt-0.5">
                    {activeCluster.sourceName}
                  </h3>
                  <p className="text-xs text-[#687080]">
                    {matchedSource?.location.address || 'Gram Panchayat Bagru Rural'}
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded uppercase border ${
                      activeCluster.status === 'verified_closed'
                        ? 'bg-[#EBF7F2] text-[#16845B] border-[#C6E7D8]'
                        : activeCluster.status === 'repaired'
                        ? 'bg-[#F4F6FC] text-[#3157D5] border-[#CCD0D8]'
                        : 'bg-[#FEF7EC] text-[#B7791F] border-[#F7E0B8]'
                    }`}
                  >
                    {activeCluster.status.replace('_', ' ')}
                  </span>
                  <div className="text-[11px] font-mono text-[#C53B42] font-bold mt-1">
                    Risk Score: {activeCluster.riskScore}/100
                  </div>
                </div>
              </div>

              {actionSuccess ? (
                <div className="p-8 bg-white border border-[#C6E7D8] rounded-xl text-center space-y-3 shadow-sm">
                  <div className="w-12 h-12 rounded-full bg-[#EBF7F2] border border-[#C6E7D8] text-[#16845B] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-bold text-[#17191F]">
                    Field FTK Certification Transmitted!
                  </h4>
                  <p className="text-xs text-[#687080] max-w-md mx-auto leading-relaxed">
                    Chemical testing values, shock chlorination dosages, post-repair potability verification, and photo proof have been signed off. Ticket forwarded to District Executive Engineer for certified resolution.
                  </p>
                  <button
                    onClick={() => setActionSuccess(false)}
                    className="px-4 py-2 bg-white hover:bg-[#F9FAFB] text-[#17191F] border border-[#E6E8ED] rounded-lg text-xs font-semibold transition-colors"
                  >
                    Modify Field Data
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResolveSubmit} className="space-y-4">
                  {/* Step Tabs for Field Worker */}
                  <div className="flex items-center gap-1 bg-[#F1F3F7] p-1 rounded-lg border border-[#E6E8ED] text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('ftk_test')}
                      className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                        activeWorkerTab === 'ftk_test'
                          ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                          : 'text-[#687080] hover:text-[#17191F]'
                      }`}
                    >
                      1. Field Chemical FTK Test
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('remedy')}
                      className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                        activeWorkerTab === 'remedy'
                          ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                          : 'text-[#687080] hover:text-[#17191F]'
                      }`}
                    >
                      2. Corrective Remediation & Re-Test
                    </button>
                  </div>

                  {/* Section 1: Chemical Vials & Inputs */}
                  {activeWorkerTab === 'ftk_test' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Vials Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FlaskConical className="w-4 h-4 text-[#3157D5]" />
                          <h4 className="font-bold text-[#17191F] text-sm">
                            Colorimetric FTK Reagent Vials (BIS 10500 : 2012)
                          </h4>
                        </div>
                        <span className="text-[11px] font-mono text-[#687080]">Chemical Color Analysis</span>
                      </div>

                      {/* Interactive Vials Visualization */}
                      <div className="bg-[#F8F9FB] border border-[#E6E8ED] rounded-xl p-4 grid grid-cols-3 gap-4 text-center">
                        {/* pH Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-2">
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
                          <span className="text-xs font-mono font-bold text-[#17191F] mt-0.5">{ph}</span>
                        </div>

                        {/* Chlorine Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-2">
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
                          <span className="text-xs font-mono font-bold text-[#17191F] mt-0.5">{chlorine} mg/L</span>
                        </div>

                        {/* Coliform H2S Tube */}
                        <div className="flex flex-col items-center">
                          <div className="test-tube mb-2">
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
                            className={`text-xs font-mono font-bold mt-0.5 ${
                              coliform === 'Positive' ? 'text-[#C53B42]' : 'text-[#16845B]'
                            }`}
                          >
                            {coliform}
                          </span>
                        </div>
                      </div>

                      {/* Numeric Parameter Inputs */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8F9FB] p-3 rounded-xl border border-[#E6E8ED] font-mono text-xs">
                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">pH (6.5 - 8.5)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="14"
                            value={ph}
                            onChange={(e) => setPh(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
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
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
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
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Coliform H2S Vial</label>
                          <select
                            value={coliform}
                            onChange={(e) => setColiform(e.target.value as any)}
                            className={`w-full rounded-lg px-2 py-1.5 font-bold border ${
                              coliform === 'Positive'
                                ? 'bg-[#FDE8E9] border-[#F5C2C4] text-[#C53B42]'
                                : 'bg-[#EBF7F2] border-[#C6E7D8] text-[#16845B]'
                            }`}
                          >
                            <option value="Positive">POSITIVE (Contaminated)</option>
                            <option value="Negative">NEGATIVE (Safe)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">TDS (&lt;500 mg/L)</label>
                          <input
                            type="number"
                            value={tds}
                            onChange={(e) => setTds(parseInt(e.target.value) || 0)}
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Nitrate (&lt;45 mg/L)</label>
                          <input
                            type="number"
                            value={nitrate}
                            onChange={(e) => setNitrate(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Fluoride (&lt;1.5 mg/L)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={fluoride}
                            onChange={(e) => setFluoride(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2.5 py-1.5 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#687080] mb-1">Live BIS Verdict</label>
                          <div
                            className={`text-center py-1.5 rounded-lg text-[10px] font-bold uppercase border ${
                              initialVerdict === 'POTABLE_SAFE'
                                ? 'bg-[#EBF7F2] border-[#C6E7D8] text-[#16845B]'
                                : initialVerdict === 'REQUIRES_TREATMENT'
                                ? 'bg-[#FEF7EC] border-[#F7E0B8] text-[#B7791F]'
                                : 'bg-[#FDE8E9] border-[#F5C2C4] text-[#C53B42]'
                            }`}
                          >
                            {initialVerdict.replace('_', ' ')}
                          </div>
                        </div>
                      </div>

                      {violations.length > 0 && (
                        <div className="p-3 bg-[#FDE8E9] border border-[#F5C2C4] rounded-lg text-[11px] text-[#C53B42] space-y-1">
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
                          className="px-4 py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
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
                      <div className="space-y-3 bg-[#F8F9FB] p-4 rounded-xl border border-[#E6E8ED]">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#17191F] text-sm">
                            Corrective Maintenance Performed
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
                          <label className="block text-xs font-semibold text-[#17191F] mb-2">
                            Remediation Action Type:
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {[
                              { id: 'shock_chlorination', label: 'Shock Chlorination / Bleach' },
                              { id: 'pipeline_repair', label: 'Pipe Joint Welding & Patch' },
                              { id: 'pump_replacement', label: 'Pump Valve Replacement' },
                              { id: 'valve_servicing', label: 'Flush & De-silting Service' },
                              { id: 'source_isolation', label: 'Source Advisory Isolation' },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setRemedyType(cat.id as any)}
                                className={`p-2.5 rounded-lg text-xs font-semibold border text-left transition-all ${
                                  remedyType === cat.id
                                    ? 'bg-[#F4F6FC] border-[#3157D5] text-[#3157D5] ring-1 ring-[#3157D5]'
                                    : 'bg-white border-[#E6E8ED] text-[#687080] hover:bg-[#F9FAFB] hover:border-[#CCD0D8]'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#687080] mb-1">
                            Maintenance Notes:
                          </label>
                          <textarea
                            rows={2}
                            value={actionNotes}
                            onChange={(e) => setActionNotes(e.target.value)}
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg p-2.5 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                          />
                        </div>

                        {/* Post-Repair Chemical Values */}
                        <div className="pt-2 border-t border-[#E6E8ED]">
                          <label className="block text-xs font-bold text-[#16845B] mb-2">
                            Post-Repair FTK Re-Test (Must Validate Potability):
                          </label>
                          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post pH</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postPh}
                                onChange={(e) => setPostPh(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2 py-1 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Turbidity</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postTurbidity}
                                onChange={(e) => setPostTurbidity(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2 py-1 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Chlorine</span>
                              <input
                                type="number"
                                step="0.05"
                                value={postChlorine}
                                onChange={(e) => setPostChlorine(parseFloat(e.target.value) || 0)}
                                className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2 py-1 text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#687080] block mb-0.5">Post Coliform</span>
                              <select
                                value={postColiform}
                                onChange={(e) => setPostColiform(e.target.value as any)}
                                className="w-full bg-white border border-[#E6E8ED] rounded-lg px-2 py-1 text-[#16845B] font-bold focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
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
                          className="px-4 py-2.5 bg-white border border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] text-[#17191F] text-xs font-semibold rounded-lg transition-colors"
                        >
                          <span>← Back to FTK</span>
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="flex-1 py-2.5 rounded-lg bg-[#3157D5] hover:bg-[#2545B0] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                        >
                          {isSubmitting ? (
                            <span>Transmitting FTK Certification to District Authority...</span>
                          ) : (
                            <>
                              <FileCheck2 className="w-4 h-4" />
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
            <div className="bg-white border border-[#E6E8ED] rounded-xl p-8 text-center text-[#687080] shadow-sm">
              Select an assigned incident cluster to inspect and record Field Test Kit values.
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Chlorination Dosing Calculator */}
      {isDosingModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border border-[#E6E8ED] rounded-xl shadow-xl w-full max-w-sm p-5 space-y-4 text-[#17191F]">
            <div className="flex items-center justify-between border-b border-[#E6E8ED] pb-2.5">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#3157D5]" />
                <h4 className="font-bold text-xs text-[#17191F] uppercase tracking-wider">
                  Chlorination Dosing Calculator
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="text-[#687080] hover:text-[#17191F] p-1 rounded hover:bg-[#F1F3F7] transition-colors"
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
                  className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                />
              </div>

              <div className="bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg p-3 flex items-center justify-between">
                <span className="text-[#687080] text-xs">Recommended Bleach (33% Cl):</span>
                <span className="font-mono font-bold text-base text-[#3157D5]">
                  {recommendedBleachGrams} grams
                </span>
              </div>

              <p className="text-[11px] text-[#687080] italic">
                *Based on CPHEEO rural drinking water guidelines (10 mg/L shock dose for disinfection).
              </p>

              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="w-full py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white font-semibold text-xs rounded-lg transition-colors"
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
