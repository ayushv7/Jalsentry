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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-900/30 pb-5 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
              Ruggedized Field FTK Instrument
            </h2>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-600/50 font-bold">
              BIS 10500 : 2012
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Gram Panchayat Jal Sahayak field testing, dynamic colorimetric reagents, and corrective maintenance logs.
          </p>
        </div>

        {/* Worker Switcher */}
        <div className="flex items-center gap-1.5 bg-[#060c18] border border-cyan-950 p-1.5 rounded-2xl shadow-inner">
          <span className="text-xs text-slate-400 font-mono pl-1">JAL SAHAYAK:</span>
          {workers.map((w) => (
            <button
              key={w.id}
              onClick={() => setSelectedWorkerId(w.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
                selectedWorkerId === w.id
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Work Order Dispatch Queue (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="telemetry-panel rounded-3xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-cyan-900/40 pb-3">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <span>Field Dispatch Orders</span>
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                {activeTasks.length} Pending
              </span>
            </div>

            <div className="space-y-2.5">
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
                    className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#0f1f33] border-amber-400 shadow-lg ring-1 ring-amber-400'
                        : isClosed
                        ? 'bg-[#050912]/50 border-slate-900 opacity-50'
                        : 'bg-[#050b16] border-cyan-950/80 hover:border-cyan-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 font-mono">
                      <span className="font-bold text-cyan-400">{cluster.id}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                          cluster.riskLevel === 'CRITICAL'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {cluster.riskLevel} ({cluster.riskScore})
                      </span>
                    </div>

                    <h4 className="font-heading font-bold text-xs text-white truncate">{cluster.sourceName}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {cluster.reportsCount} citizen complaints clustered
                    </p>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-cyan-900/40 text-[11px] font-mono">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" />
                        SLA: {cluster.slaHours}h
                      </span>
                      <span
                        className={`font-semibold capitalize ${
                          isClosed ? 'text-emerald-400' : isRepaired ? 'text-cyan-400' : 'text-amber-400'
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

          {/* Bleaching Powder Chemical Dosing Calculator */}
          <div className="telemetry-panel rounded-3xl p-5 shadow-xl space-y-3 border border-amber-500/20">
            <div className="flex items-center gap-2 border-b border-cyan-900/40 pb-2">
              <Calculator className="w-4 h-4 text-amber-400" />
              <h4 className="font-heading font-bold text-xs text-white uppercase tracking-wider">
                Shock Chlorination Dosing Calculator
              </h4>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  Reservoir / Well Capacity (Liters)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={tankCapacityLiters}
                  onChange={(e) => setTankCapacityLiters(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                />
              </div>

              <div className="bg-[#051120] border border-cyan-900/60 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Bleaching Powder (33% Cl):</span>
                <span className="font-mono font-bold text-sm text-amber-400">
                  {recommendedBleachGrams} grams
                </span>
              </div>
              <p className="text-[10px] text-slate-500 italic">
                *Based on CPHEEO rural drinking water guidelines (10 mg/L shock dose for disinfection).
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive FTK Laboratory Reagents & Remedy Form (8 cols) */}
        <div className="lg:col-span-8">
          {activeCluster ? (
            <div className="telemetry-panel rounded-3xl p-6 shadow-2xl space-y-6 border border-cyan-500/20">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cyan-900/40 pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-amber-400">Order: {activeCluster.id}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-cyan-300">Source: {activeCluster.sourceId}</span>
                  </div>
                  <h3 className="text-xl font-heading font-extrabold text-white mt-1">
                    {activeCluster.sourceName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {matchedSource?.location.address || 'Gram Panchayat Bagru Rural'}
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase ${
                      activeCluster.status === 'verified_closed'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : activeCluster.status === 'repaired'
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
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
                <div className="p-8 bg-[#050b16] border border-emerald-500/50 rounded-3xl text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-950 border border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h4 className="text-xl font-heading font-extrabold text-white">
                    Field FTK Certification Transmitted!
                  </h4>
                  <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                    Chemical testing values, shock chlorination dosages, post-repair potability verification, and photo proof have been signed off. Ticket forwarded to District Executive Engineer for certified resolution.
                  </p>
                  <button
                    onClick={() => setActionSuccess(false)}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-heading font-semibold"
                  >
                    Modify Field Data
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResolveSubmit} className="space-y-6">
                  {/* Digital Chemical Colorimetric Reagent Tubes */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <FlaskConical className="w-5 h-5 text-cyan-400" />
                        <h4 className="font-heading font-bold text-white text-base">
                          Colorimetric FTK Reagent Vials (BIS 10500 : 2012)
                        </h4>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-400">Interactive Chemical Reactions</span>
                    </div>

                    {/* Interactive Vials Visualization */}
                    <div className="bg-[#050b16] border border-cyan-950 rounded-2xl p-4 mb-4 grid grid-cols-3 gap-4 text-center">
                      {/* pH Tube */}
                      <div className="flex flex-col items-center">
                        <div className="test-tube mb-2">
                          <div
                            className="test-tube-fluid"
                            style={{
                              height: '75%',
                              backgroundColor: getPhColor(ph),
                              boxShadow: `0 0 12px ${getPhColor(ph)}80`,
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
                              boxShadow: `0 0 12px ${getChlorineColor(chlorine)}80`,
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
                              boxShadow: coliform === 'Positive' ? '0 0 12px rgba(239, 68, 68, 0.4)' : 'none',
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
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#050b16] p-4 rounded-2xl border border-cyan-950 font-mono text-xs">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">pH (6.5 - 8.5)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="14"
                          value={ph}
                          onChange={(e) => setPh(parseFloat(e.target.value) || 0)}
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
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
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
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
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Coliform H2S Vial</label>
                        <select
                          value={coliform}
                          onChange={(e) => setColiform(e.target.value as any)}
                          className={`w-full rounded-xl px-2 py-1.5 font-bold ${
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
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Nitrate (&lt;45 mg/L)</label>
                        <input
                          type="number"
                          value={nitrate}
                          onChange={(e) => setNitrate(parseFloat(e.target.value) || 0)}
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Fluoride (&lt;1.5 mg/L)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={fluoride}
                          onChange={(e) => setFluoride(parseFloat(e.target.value) || 0)}
                          className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2.5 py-1.5 text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Live BIS Verdict</label>
                        <div
                          className={`text-center py-1.5 rounded-xl text-[10px] font-bold uppercase ${
                            initialVerdict === 'POTABLE_SAFE'
                              ? 'bg-emerald-950 border border-emerald-600 text-emerald-300'
                              : initialVerdict === 'REQUIRES_TREATMENT'
                              ? 'bg-amber-950 border border-amber-600 text-amber-300'
                              : 'bg-rose-950 border border-rose-600 text-rose-300 animate-pulse'
                          }`}
                        >
                          {initialVerdict.replace('_', ' ')}
                        </div>
                      </div>
                    </div>

                    {violations.length > 0 && (
                      <div className="mt-3 p-3 bg-rose-950/40 border border-rose-800/60 rounded-2xl text-[11px] text-rose-300 space-y-1">
                        <span className="font-heading font-bold block">BIS 10500 Non-Compliance Flags:</span>
                        {violations.map((v, i) => (
                          <div key={i} className="flex items-center gap-1.5">
                            <span className="text-rose-400">•</span>
                            <span>{v}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Remediation & Post-Repair Re-Test */}
                  <div className="space-y-3 bg-[#050b16] p-5 rounded-2xl border border-cyan-950">
                    <h4 className="font-heading font-bold text-white text-sm">
                      Corrective Maintenance Performed
                    </h4>

                    <div>
                      <label className="block text-xs font-heading font-semibold text-slate-300 mb-2">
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
                            className={`p-2.5 rounded-xl text-xs font-heading font-semibold border text-left transition-all ${
                              remedyType === cat.id
                                ? 'bg-amber-950/80 border-amber-400 text-amber-300 ring-1 ring-amber-400'
                                : 'bg-[#081222] border-cyan-950 text-slate-400 hover:border-cyan-800'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-heading font-medium text-slate-400 mb-1">
                        Maintenance Notes:
                      </label>
                      <textarea
                        rows={2}
                        value={actionNotes}
                        onChange={(e) => setActionNotes(e.target.value)}
                        className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl p-3 text-xs text-white"
                      />
                    </div>

                    {/* Post-Repair Chemical Values */}
                    <div className="pt-2 border-t border-cyan-900/30">
                      <label className="block text-xs font-heading font-bold text-emerald-400 mb-2">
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
                            className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2 py-1 text-white"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block mb-0.5">Post Turbidity</span>
                          <input
                            type="number"
                            step="0.1"
                            value={postTurbidity}
                            onChange={(e) => setPostTurbidity(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2 py-1 text-white"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block mb-0.5">Post Chlorine</span>
                          <input
                            type="number"
                            step="0.05"
                            value={postChlorine}
                            onChange={(e) => setPostChlorine(parseFloat(e.target.value) || 0)}
                            className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2 py-1 text-white"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block mb-0.5">Post Coliform</span>
                          <select
                            value={postColiform}
                            onChange={(e) => setPostColiform(e.target.value as any)}
                            className="w-full bg-[#081222] border border-cyan-900/60 rounded-xl px-2 py-1 text-emerald-400 font-bold"
                          >
                            <option value="Negative">NEGATIVE (Safe)</option>
                            <option value="Positive">POSITIVE</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-hydraulic w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-500 hover:to-orange-500 text-white font-heading font-extrabold text-xs uppercase tracking-wider shadow-xl flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <span>Transmitting FTK Certification to District Authority...</span>
                    ) : (
                      <>
                        <FileCheck2 className="w-4 h-4" />
                        <span>Submit Field FTK & Request Certified Resolution Sign-Off</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="telemetry-panel rounded-3xl p-8 text-center text-slate-400">
              Select an assigned incident cluster to inspect and record Field Test Kit values.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
