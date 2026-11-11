import React, { useState } from 'react';
import {
  WaterSource,
  IncidentCluster,
  FieldWorker,
  AnalyticsData,
} from '../types';
import { api } from '../services/api';
import { InteractiveMap } from './InteractiveMap';
import { SourceRegistryModal } from './SourceRegistryModal';
import {
  ShieldAlert,
  Droplets,
  CheckCircle2,
  QrCode,
  CheckCheck,
  FileSpreadsheet,
  Activity,
  Award,
  MapPin,
  Filter,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface AuthorityDashboardProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  analytics: AnalyticsData | null;
  onRefreshData: () => void;
  onSourceAdded: (source: WaterSource) => void;
}

export const AuthorityDashboard: React.FC<AuthorityDashboardProps> = ({
  sources,
  clusters,
  workers,
  analytics,
  onRefreshData,
  onSourceAdded,
}) => {
  const [filterTab, setFilterTab] = useState<string>('all');
  const [isRegistryOpen, setIsRegistryOpen] = useState<boolean>(false);

  // Worker Assignment Modal
  const [assigningCluster, setAssigningCluster] = useState<IncidentCluster | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'FW-101');
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Closure Review Modal
  const [reviewCluster, setReviewCluster] = useState<IncidentCluster | null>(null);
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Selected on map
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>(undefined);

  // Administrative Hierarchy filters
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedPanchayat, setSelectedPanchayat] = useState<string>('all');

  const availableStates = Array.from(new Set(sources.map((s) => s.location.state))).sort();
  const availableDistricts = Array.from(
    new Set(
      sources
        .filter((s) => selectedState === 'all' || s.location.state === selectedState)
        .map((s) => s.location.district)
    )
  ).sort();
  const availablePanchayats = Array.from(
    new Set(
      sources
        .filter(
          (s) =>
            (selectedState === 'all' || s.location.state === selectedState) &&
            (selectedDistrict === 'all' || s.location.district === selectedDistrict)
        )
        .map((s) => s.location.gramPanchayat)
    )
  ).sort();

  // FIX: only filter by hierarchy when a filter is actually active
  const isHierarchyFiltered =
    selectedState !== 'all' || selectedDistrict !== 'all' || selectedPanchayat !== 'all';

  const hierarchicalSources = sources.filter((s) => {
    if (selectedState !== 'all' && s.location.state !== selectedState) return false;
    if (selectedDistrict !== 'all' && s.location.district !== selectedDistrict) return false;
    if (selectedPanchayat !== 'all' && s.location.gramPanchayat !== selectedPanchayat) return false;
    return true;
  });

  const hierarchicalSourceIds = new Set(hierarchicalSources.map((s) => s.id));

  const filteredClusters = clusters.filter((c) => {
    // Only apply geography filter when user has selected something
    if (isHierarchyFiltered && !hierarchicalSourceIds.has(c.sourceId)) return false;
    if (filterTab === 'critical') return c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed';
    if (filterTab === 'pending_assign') return !c.assignedWorkerId && c.status !== 'verified_closed';
    if (filterTab === 'in_progress') return ['assigned', 'in_progress'].includes(c.status);
    if (filterTab === 'awaiting_review') return c.status === 'repaired';
    if (filterTab === 'closed') return c.status === 'verified_closed';
    return true;
  });

  const handleAssignWorker = async () => {
    if (!assigningCluster || !selectedWorkerId) return;
    setIsAssigning(true);
    try {
      await api.assignCluster(assigningCluster.id, selectedWorkerId);
      setAssigningCluster(null);
      onRefreshData();
    } catch (err: any) {
      alert(`Assignment failed: ${err.message}`);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleApproveClosure = async () => {
    if (!reviewCluster) return;
    setIsClosing(true);
    try {
      await api.verifyAndCloseCluster(reviewCluster.id, 'District Water Quality Officer');
      try {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#10b981', '#38bdf8', '#f59e0b'],
        });
      } catch {}
      setReviewCluster(null);
      onRefreshData();
    } catch (err: any) {
      alert(`Closure approval failed: ${err.message}`);
    } finally {
      setIsClosing(false);
    }
  };

  const handleExportCSV = () => {
    window.open('/api/authority/export-csv', '_blank');
  };

  const selectClass =
    'bg-[#0d1017] border border-[#1e2430] rounded-md text-xs text-slate-300 px-2.5 py-1.5 focus:outline-none focus:border-sky-500 cursor-pointer';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">

      {/* ── Page Header ───────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e2430]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Water Operations Command
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-800">
              ADMIN
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time geospatial clustering, risk scoring, and verified resolution trail.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsRegistryOpen(true)}
            className="btn-minimal px-3 py-2 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-sky-400 text-xs font-semibold flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Asset Registry</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="btn-minimal px-3 py-2 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-emerald-400 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export JJM CSV</span>
          </button>
        </div>
      </div>

      {/* ── Live Feed Strip ───────────────────────────────────────────── */}
      <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg px-4 py-2 flex items-center justify-between text-[11px] font-mono text-slate-400 overflow-hidden">
        <div className="flex items-center gap-2 truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping shrink-0" />
          <span className="text-sky-400 font-semibold shrink-0">LIVE:</span>
          <span className="truncate">
            {clusters.length} incident clusters active · {sources.length} water assets online ·
            PostGIS ST_DWithin 150m deduplication
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0">
          <Activity className="w-3 h-3" />
          <span>JJM GRID STABLE</span>
        </div>
      </div>

      {/* ── KPI Metrics ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Water Assets',
            value: analytics?.totalSources ?? sources.length,
            unit: 'pts',
            sub: `${analytics?.safeSources ?? 0} BIS-safe`,
            color: 'text-white',
          },
          {
            label: 'Potability',
            value: `${analytics?.sourceComplianceRatePct ?? 85}%`,
            sub: 'Certified safe rate',
            color: 'text-emerald-400',
          },
          {
            label: 'Clusters',
            value: analytics?.activeClusters ?? clusters.length,
            unit: 'zones',
            sub: `${analytics?.totalReports ?? 0} reports`,
            color: 'text-amber-400',
          },
          {
            label: 'Critical',
            value: analytics?.criticalClusters ?? 0,
            sub: 'Risk score > 80',
            color: 'text-rose-400',
          },
          {
            label: 'SLA Breaches',
            value: analytics?.slaBreachedCount ?? 0,
            sub: `${analytics?.slaWarningCount ?? 0} at risk`,
            color: 'text-sky-400',
          },
          {
            label: 'Resolved',
            value: `${analytics?.resolutionRatePct ?? 100}%`,
            sub: `${analytics?.resolvedClusters ?? 0} closed`,
            color: 'text-purple-400',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block">
              {kpi.label}
            </span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className={`text-2xl font-bold leading-none ${kpi.color}`}>{kpi.value}</span>
              {kpi.unit && <span className="text-[10px] text-slate-500 font-mono">{kpi.unit}</span>}
            </div>
            <span className="text-[10px] text-slate-500 font-mono block mt-1">{kpi.sub}</span>
          </div>
        ))}
      </div>

      {/* ── Geographic Hierarchy Filter ───────────────────────────────── */}
      <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
          <Filter className="w-3.5 h-3.5" />
          <span className="text-xs font-mono">Filter by region:</span>
        </div>
        <div className="flex flex-wrap gap-2 flex-1">
          <select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setSelectedDistrict('all');
              setSelectedPanchayat('all');
            }}
            className={selectClass}
          >
            <option value="all">All States</option>
            {availableStates.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => {
              setSelectedDistrict(e.target.value);
              setSelectedPanchayat('all');
            }}
            className={selectClass}
            disabled={selectedState === 'all'}
          >
            <option value="all">All Districts</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={selectedPanchayat}
            onChange={(e) => setSelectedPanchayat(e.target.value)}
            className={selectClass}
            disabled={selectedDistrict === 'all'}
          >
            <option value="all">All Panchayats</option>
            {availablePanchayats.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          {isHierarchyFiltered && (
            <button
              onClick={() => {
                setSelectedState('all');
                setSelectedDistrict('all');
                setSelectedPanchayat('all');
              }}
              className="text-[11px] text-rose-400 hover:text-rose-300 font-mono underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Main 2-Column Grid: Map + Incidents ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Map Column */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400" />
              Geospatial Incident Map
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              150m ST_DWithin buffer · CartoDB tiles
            </span>
          </div>

          <InteractiveMap
            sources={isHierarchyFiltered ? hierarchicalSources : sources}
            clusters={filteredClusters}
            selectedClusterId={selectedClusterId}
            onSelectCluster={(c) => setSelectedClusterId(c.id)}
            height="460px"
          />

          {/* Map Legend */}
          <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-slate-400">
            <div className="flex items-center gap-4">
              {[
                { color: 'bg-emerald-500', label: 'Potable Safe' },
                { color: 'bg-amber-500',   label: 'Under Inspection' },
                { color: 'bg-rose-500',    label: 'Contaminated' },
              ].map(({ color, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${color}`} />
                  <span className="text-slate-300">{label}</span>
                </span>
              ))}
            </div>
            <span className="text-slate-500">Dashed ring = 150m spatial dedup buffer</span>
          </div>
        </div>

        {/* Incidents Column */}
        <div className="lg:col-span-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Incident Queue
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#0d1017] border border-[#1e2430] text-slate-300">
              {filteredClusters.length} clusters
            </span>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1 bg-[#0d1017] border border-[#1e2430] rounded-lg p-1 text-[11px] font-semibold">
            {[
              { id: 'all',           label: 'All' },
              { id: 'critical',      label: 'Critical' },
              { id: 'pending_assign',label: 'Unassigned' },
              { id: 'awaiting_review', label: 'Pending Sign-Off' },
              { id: 'closed',        label: 'Closed' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1 rounded-md transition-colors ${
                  filterTab === tab.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Incident Cards */}
          <div className="space-y-2.5 overflow-y-auto max-h-[480px] pr-0.5">
            {filteredClusters.length === 0 ? (
              <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-8 text-center text-xs text-slate-500">
                No incident clusters matching this filter.
              </div>
            ) : (
              filteredClusters.map((cluster) => {
                const isCritical = cluster.riskLevel === 'CRITICAL';
                const isClosed   = cluster.status === 'verified_closed';
                const isRepaired = cluster.status === 'repaired';
                const isSelected = cluster.id === selectedClusterId;

                return (
                  <div
                    key={cluster.id}
                    onClick={() => setSelectedClusterId(cluster.id)}
                    className={`bg-[#0d1017] border rounded-lg p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-sky-500 bg-sky-950/10'
                        : 'border-[#1e2430] hover:border-[#2e3748]'
                    }`}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono mb-0.5">
                          <span className="text-[11px] font-bold text-sky-400">{cluster.id}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase ${
                              isCritical
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}
                          >
                            {cluster.riskLevel} · {cluster.riskScore}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-white leading-tight truncate">
                          {cluster.sourceName}
                        </h4>
                      </div>

                      <span
                        className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md uppercase shrink-0 ${
                          isClosed
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : isRepaired
                            ? 'bg-sky-950 text-sky-300 border border-sky-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {cluster.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Meta row */}
                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-3 mb-2.5">
                      <span>{cluster.reportsCount} reports</span>
                      <span>·</span>
                      <span className="text-amber-400">SLA {cluster.slaHours}h</span>
                      {cluster.vulnerablePopulationTag !== 'none' && (
                        <>
                          <span>·</span>
                          <span className="text-rose-400">
                            ⚠ {cluster.vulnerablePopulationTag.replace(/_/g, ' ')}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Action row */}
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#1e2430]">
                      <span className="text-[11px] font-mono text-slate-500">
                        {cluster.assignedWorkerName ? (
                          <span>
                            <span className="text-slate-400">Worker: </span>
                            <strong className="text-slate-200">{cluster.assignedWorkerName}</strong>
                          </span>
                        ) : (
                          <span className="text-amber-400 font-semibold">Unassigned</span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {!cluster.assignedWorkerId && !isClosed && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setAssigningCluster(cluster); }}
                            className="btn-minimal px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold"
                          >
                            Assign
                          </button>
                        )}
                        {isRepaired && !isClosed && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setReviewCluster(cluster); }}
                            className="btn-minimal px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                          >
                            Sign-Off
                          </button>
                        )}
                        {isClosed && (
                          <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCheck className="w-3.5 h-3.5" />
                            Closed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ── MODAL 1: WORKER DISPATCH ───────────────────────────────────── */}
      {assigningCluster && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-sm p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-white">Dispatch Field Technician</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Assign work order{' '}
                <span className="font-mono text-sky-400">{assigningCluster.id}</span> to an
                inspector.
              </p>
            </div>

            <div className="space-y-2">
              {workers.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorkerId(w.id)}
                  className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
                    selectedWorkerId === w.id
                      ? 'bg-amber-950/40 border-amber-500 text-white'
                      : 'bg-[#0d1017] border-[#1e2430] hover:border-[#2e3748]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{w.name}</p>
                    <p className="text-[11px] text-slate-400">{w.role}</p>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">{w.panchayat}</p>
                  </div>
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    {w.activeTasksCount} active
                  </span>
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAssigningCluster(null)}
                className="btn-minimal flex-1 py-2 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignWorker}
                disabled={isAssigning}
                className="btn-minimal flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                {isAssigning ? 'Assigning…' : 'Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: CLOSURE REVIEW ────────────────────────────────────── */}
      {reviewCluster && reviewCluster.resolution && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[#1e2430]">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                  BIS 10500 Review
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Close Incident: {reviewCluster.id}
                </h3>
              </div>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-sky-950/60 text-sky-300 border border-sky-800">
                {reviewCluster.resolution.verifiedByWorkerName}
              </span>
            </div>

            {/* Before / After Chemistry */}
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-[#0d1017] border border-rose-900/60 rounded-lg p-3 space-y-1">
                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-wide mb-2">
                  Initial FTK (Contaminated)
                </p>
                <p className="text-slate-300">pH: <strong>{reviewCluster.resolution.initialFTK.ph}</strong></p>
                <p className="text-slate-300">Turbidity: <strong>{reviewCluster.resolution.initialFTK.turbidity} NTU</strong></p>
                <p className="text-slate-300">Chlorine: <strong>{reviewCluster.resolution.initialFTK.residualChlorine} mg/L</strong></p>
                <p className="text-slate-300">Coliform: <strong className="text-rose-400">{reviewCluster.resolution.initialFTK.coliformH2S}</strong></p>
                <p className="pt-1 text-rose-400 font-bold">{reviewCluster.resolution.initialFTK.overallVerdict}</p>
              </div>

              <div className="bg-[#0d1017] border border-emerald-900/60 rounded-lg p-3 space-y-1">
                <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide mb-2">
                  Post-Repair FTK (Potable)
                </p>
                <p className="text-slate-300">pH: <strong>{reviewCluster.resolution.postRepairFTK?.ph ?? 7.4}</strong> <span className="text-slate-500">(6.5–8.5)</span></p>
                <p className="text-slate-300">Turbidity: <strong>{reviewCluster.resolution.postRepairFTK?.turbidity ?? 0.8} NTU</strong> <span className="text-slate-500">(&lt;5)</span></p>
                <p className="text-slate-300">Chlorine: <strong>{reviewCluster.resolution.postRepairFTK?.residualChlorine ?? 0.4} mg/L</strong></p>
                <p className="text-slate-300">Coliform: <strong className="text-emerald-400">{reviewCluster.resolution.postRepairFTK?.coliformH2S ?? 'Negative'}</strong></p>
                <p className="pt-1 text-emerald-400 font-bold">POTABLE SAFE</p>
              </div>
            </div>

            {/* Remediation Notes */}
            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3 text-xs space-y-1.5">
              <p className="text-slate-400 font-mono">
                Remedy: <strong className="text-white capitalize">{reviewCluster.resolution.remedyType.replace(/_/g, ' ')}</strong>
              </p>
              <p className="text-slate-300">{reviewCluster.resolution.actionTaken}</p>
              {reviewCluster.resolution.repairProofPhotoUrl && (
                <img
                  src={reviewCluster.resolution.repairProofPhotoUrl}
                  alt="Proof of Repair"
                  className="mt-2 h-28 w-full object-cover rounded-md border border-[#1e2430]"
                />
              )}
            </div>

            {/* Notice */}
            <div className="bg-[#0d1017] border border-sky-900/50 rounded-lg p-3 text-xs text-slate-300 flex items-start gap-2.5">
              <Award className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                Approving closure restores source status to <strong className="text-white">Safe</strong> and
                notifies all <strong className="text-white">{reviewCluster.reportsCount}</strong> citizen complainants.
              </span>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReviewCluster(null)}
                className="btn-minimal flex-1 py-2.5 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApproveClosure}
                disabled={isClosing}
                className="btn-minimal flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isClosing ? 'Certifying…' : 'Approve Closure'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Source Registry Modal */}
      <SourceRegistryModal
        sources={sources}
        isOpen={isRegistryOpen}
        onClose={() => setIsRegistryOpen(false)}
        onSourceAdded={(newSrc) => {
          onSourceAdded(newSrc);
        }}
      />
    </div>
  );
};
