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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e2430] pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Field Worker FTK Testing & Resolution Portal
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-600/50 font-bold">
              BIS 10500 : 2012
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Gram Panchayat Jal Sahayak field testing, digital reagent verification, and corrective maintenance logs.
          </p>
        </div>

        {/* Worker Switcher */}
        <div className="flex items-center gap-1 bg-[#12161f] border border-[#1e2430] p-1 rounded-lg">
          <span className="text-xs text-slate-400 font-mono pl-1 pr-1">Worker:</span>
          {workers.map((w) => (
            <button
              key={w.id}
              onClick={() => setSelectedWorkerId(w.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                selectedWorkerId === w.id
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-white'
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
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg p-4">
            <div className="flex items-center justify-between mb-3 border-b border-[#1e2430] pb-2.5">
              <h3 className="font-bold text-xs text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Wrench className="w-3.5 h-3.5 text-amber-400" />
                <span>Field Dispatch Orders</span>
              </h3>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-[#0d1017] text-slate-300 border border-[#1e2430]">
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
                        ? 'bg-[#18202e] border-amber-500'
                        : isClosed
                        ? 'bg-[#0d1017]/50 border-[#1e2430] opacity-50'
                        : 'bg-[#0d1017] border-[#1e2430] hover:border-[#2e3748]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 font-mono">
                      <span className="font-bold text-sky-400">{cluster.id}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                          cluster.riskLevel === 'CRITICAL'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {cluster.riskLevel} ({cluster.riskScore})
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-white truncate">{cluster.sourceName}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {cluster.reportsCount} citizen complaints clustered
                    </p>

                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#1e2430] text-[11px] font-mono">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" />
                        SLA: {cluster.slaHours}h
                      </span>
                      <span
                        className={`font-semibold capitalize ${
                          isClosed ? 'text-emerald-400' : isRepaired ? 'text-sky-400' : 'text-amber-400'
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
            className="w-full p-3 rounded-lg bg-[#0d1017] border border-[#1e2430] hover:border-amber-500/60 text-left flex items-center justify-between text-xs transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-[#18202e] text-amber-400 flex items-center justify-center">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-white">Chlorination Dosing Helper</p>
                <p className="text-[11px] text-slate-400">Calculate shock bleach dose</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Right Column: Interactive FTK Laboratory Reagents & Remedy Form (8 cols) */}
        <div className="lg:col-span-8">
          {activeCluster ? (
            <div className="bg-[#12161f] border border-[#1e2430] rounded-lg p-5 space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1e2430] pb-3">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-amber-400">Order: {activeCluster.id}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-sky-400">Source: {activeCluster.sourceId}</span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {activeCluster.sourceName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {matchedSource?.location.address || 'Gram Panchayat Bagru Rural'}
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded uppercase ${
                      activeCluster.status === 'verified_closed'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : activeCluster.status === 'repaired'
                        ? 'bg-sky-950 text-sky-300 border border-sky-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {activeCluster.status.replace('_', ' ')}
                  </span>
                  <div className="text-[11px] font-mono text-rose-400 font-bold mt-1">
                    Risk Score: {activeCluster.riskScore}/100
                  </div>
                </div>
              </div>

              {actionSuccess ? (
                <div className="p-8 bg-[#0d1017] border border-emerald-800/60 rounded-lg text-center space-y-3">
                  <div className="w-12 h-12 rounded-lg bg-emerald-950/60 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-bold text-white">
                    Field FTK Certification Transmitted!
                  </h4>
                  <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                    Chemical testing values, shock chlorination dosages, post-repair potability verification, and photo proof have been signed off. Ticket forwarded to District Executive Engineer for certified resolution.
                  </p>
                  <button
                    onClick={() => setActionSuccess(false)}
                    className="px-4 py-2 bg-[#1e2430] hover:bg-[#283244] text-white rounded-lg text-xs font-semibold"
                  >
                    Modify Field Data
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResolveSubmit} className="space-y-4">
                  {/* Step Tabs for Field Worker */}
                  <div className="flex items-center gap-1 bg-[#0d1017] p-1 rounded-lg border border-[#1e2430] text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('ftk_test')}
                      className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                        activeWorkerTab === 'ftk_test'
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      1. Field Chemical FTK Test
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveWorkerTab('remedy')}
                      className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                        activeWorkerTab === 'remedy'
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-400 hover:text-white'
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
                          <FlaskConical className="w-4 h-4 text-sky-400" />
                          <h4 className="font-bold text-white text-sm">
                            Colorimetric FTK Reagent Vials (BIS 10500 : 2012)
                          </h4>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">Chemical Color Analysis</span>
                      </div>

                      {/* Interactive Vials Visualization */}
                      <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4 grid grid-cols-3 gap-4 text-center">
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
                          <span className="text-[10px] font-mono text-slate-400">pH VIAL</span>
                          <span className="text-xs font-mono font-bold text-white mt-0.5">{ph}</span>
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
                          <span className="text-[10px] font-mono text-slate-400">CHLORINE</span>
                          <span className="text-xs font-mono font-bold text-white mt-0.5">{chlorine} mg/L</span>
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
                          <span className="text-[10px] font-mono text-slate-400">H2S BACTERIA</span>
                          <span
                            className={`text-xs font-mono font-bold mt-0.5 ${
                              coliform === 'Positive' ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {coliform}
                          </span>
                        </div>
                      </div>

                      {/* Numeric Parameter Inputs */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0d1017] p-3 rounded-lg border border-[#1e2430] font-mono text-xs">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">pH (6.5 - 8.5)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="14"
                            value={ph}
                            onChange={(e) => setPh(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Turbidity (&lt;5 NTU)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={turbidity}
                            onChange={(e) => setTurbidity(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Free Cl (&gt;0.2 mg/L)</label>
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            value={chlorine}
                            onChange={(e) => setChlorine(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Coliform H2S Vial</label>
                          <select
                            value={coliform}
                            onChange={(e) => setColiform(e.target.value as any)}
                            className={`w-full rounded-lg px-2 py-1.5 font-bold ${
                              coliform === 'Positive'
                                ? 'bg-rose-950 border border-rose-600 text-rose-300'
                                : 'bg-emerald-950 border border-emerald-600 text-emerald-300'
                            }`}
                          >
                            <option value="Positive">POSITIVE (Contaminated)</option>
                            <option value="Negative">NEGATIVE (Safe)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">TDS (&lt;500 mg/L)</label>
                          <input
                            type="number"
                            value={tds}
                            onChange={(e) => setTds(parseInt(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Nitrate (&lt;45 mg/L)</label>
                          <input
                            type="number"
                            value={nitrate}
                            onChange={(e) => setNitrate(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Fluoride (&lt;1.5 mg/L)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={fluoride}
                            onChange={(e) => setFluoride(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2.5 py-1.5 text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Live BIS Verdict</label>
                          <div
                            className={`text-center py-1.5 rounded-lg text-[10px] font-bold uppercase ${
                              initialVerdict === 'POTABLE_SAFE'
                                ? 'bg-emerald-950 border border-emerald-600 text-emerald-300'
                                : initialVerdict === 'REQUIRES_TREATMENT'
                                ? 'bg-amber-950 border border-amber-600 text-amber-300'
                                : 'bg-rose-950 border border-rose-600 text-rose-300'
                            }`}
                          >
                            {initialVerdict.replace('_', ' ')}
                          </div>
                        </div>
                      </div>

                      {violations.length > 0 && (
                        <div className="p-3 bg-rose-950/30 border border-rose-800/50 rounded-lg text-[11px] text-rose-300 space-y-1">
                          <span className="font-bold block">BIS 10500 Non-Compliance Flags:</span>
                          {violations.map((v, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <span className="text-rose-400">•</span>
                              <span>{v}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end pt-2 border-t border-[#1e2430]">
                        <button
                          type="button"
                          onClick={() => setActiveWorkerTab('remedy')}
                          className="btn-minimal px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"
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
                      <div className="space-y-3 bg-[#0d1017] p-4 rounded-lg border border-[#1e2430]">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-white text-sm">
                            Corrective Maintenance Performed
                          </h4>
                          <button
                            type="button"
                            onClick={() => setIsDosingModalOpen(true)}
                            className="text-xs text-amber-400 hover:underline flex items-center gap-1 font-mono"
                          >
                            <Calculator className="w-3.5 h-3.5" />
                            <span>Dosing Calculator</span>
                          </button>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-2">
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
                                    ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                                    : 'bg-[#12161f] border-[#1e2430] text-slate-400 hover:border-[#2e3748]'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1">
                            Maintenance Notes:
                          </label>
                          <textarea
                            rows={2}
                            value={actionNotes}
                            onChange={(e) => setActionNotes(e.target.value)}
                            className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg p-2.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                          />
                        </div>

                        {/* Post-Repair Chemical Values */}
                        <div className="pt-2 border-t border-[#1e2430]">
                          <label className="block text-xs font-bold text-emerald-400 mb-2">
                            Post-Repair FTK Re-Test (Must Validate Potability):
                          </label>
                          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
                            <div>
                              <span className="text-[10px] text-slate-400 block mb-0.5">Post pH</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postPh}
                                onChange={(e) => setPostPh(parseFloat(e.target.value) || 0)}
                                className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2 py-1 text-white focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block mb-0.5">Post Turbidity</span>
                              <input
                                type="number"
                                step="0.1"
                                value={postTurbidity}
                                onChange={(e) => setPostTurbidity(parseFloat(e.target.value) || 0)}
                                className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2 py-1 text-white focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block mb-0.5">Post Chlorine</span>
                              <input
                                type="number"
                                step="0.05"
                                value={postChlorine}
                                onChange={(e) => setPostChlorine(parseFloat(e.target.value) || 0)}
                                className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2 py-1 text-white focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block mb-0.5">Post Coliform</span>
                              <select
                                value={postColiform}
                                onChange={(e) => setPostColiform(e.target.value as any)}
                                className="w-full bg-[#12161f] border border-[#1e2430] rounded-lg px-2 py-1 text-emerald-400 font-bold focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="Negative">NEGATIVE (Safe)</option>
                                <option value="Positive">POSITIVE</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-[#1e2430]">
                        <button
                          type="button"
                          onClick={() => setActiveWorkerTab('ftk_test')}
                          className="btn-minimal px-4 py-3 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-slate-300 text-xs font-semibold"
                        >
                          <span>← Back to FTK</span>
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="btn-minimal flex-1 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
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
            <div className="bg-[#12161f] border border-[#1e2430] rounded-lg p-8 text-center text-slate-400">
              Select an assigned incident cluster to inspect and record Field Test Kit values.
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Chlorination Dosing Calculator */}
      {isDosingModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1e2430] pb-2.5">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-amber-400" />
                <h4 className="font-bold text-xs text-white uppercase tracking-wider">
                  Chlorination Dosing Calculator
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  Reservoir / Well Capacity (Liters)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={tankCapacityLiters}
                  onChange={(e) => setTankCapacityLiters(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3 flex items-center justify-between">
                <span className="text-slate-400 text-xs">Recommended Bleach (33% Cl):</span>
                <span className="font-mono font-bold text-base text-amber-400">
                  {recommendedBleachGrams} grams
                </span>
              </div>

              <p className="text-[11px] text-slate-400 italic">
                *Based on CPHEEO rural drinking water guidelines (10 mg/L shock dose for disinfection).
              </p>

              <button
                type="button"
                onClick={() => setIsDosingModalOpen(false)}
                className="btn-minimal w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs"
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
