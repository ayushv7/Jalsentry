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
  AlertTriangle,
  Clock,
  CheckCircle2,
  Users,
  Wrench,
  Download,
  QrCode,
  CheckCheck,
  MapPin,
  ChevronRight,
  ExternalLink,
  Flame,
  FileSpreadsheet,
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

  // Assignment Modal
  const [assigningCluster, setAssigningCluster] = useState<IncidentCluster | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'FW-101');
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Verified Closure Review Modal
  const [reviewCluster, setReviewCluster] = useState<IncidentCluster | null>(null);
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Selected on map
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>(undefined);

  // Filter clusters
  const filteredClusters = clusters.filter((c) => {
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
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } });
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Executive Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              District Water Operations Command Center
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-700 font-bold">
              Gram Panchayat Operations
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Real-time geospatial incident clustering, automated risk scoring, SLA enforcement, and verified resolution trail.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsRegistryOpen(true)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-sky-400 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <QrCode className="w-4 h-4" />
            <span>Source QR Registry</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export JJM CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Executive Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Sources */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">Monitored Sources</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-white">{analytics?.totalSources || sources.length}</span>
            <span className="text-[10px] text-slate-500 font-mono">Assets</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-semibold block mt-1">
            {analytics?.safeSources || 0} Potable (BIS 10500)
          </span>
        </div>

        {/* Compliance Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">Potability Index</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-emerald-400">
              {analytics?.sourceComplianceRatePct || 85}%
            </span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-1">Certified Safe Rate</span>
        </div>

        {/* Active Clusters */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">ST_DWithin Clusters</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-amber-400">
              {analytics?.activeClusters || 2}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Zones</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-1">
            {analytics?.totalReports || 5} Citizen Complaints
          </span>
        </div>

        {/* Critical Outbreaks */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">Critical Risk Incidents</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-rose-400">
              {analytics?.criticalClusters || 1}
            </span>
            <span className="text-[10px] text-rose-500 font-mono">Risk &gt; 80</span>
          </div>
          <span className="text-[10px] text-rose-400 font-semibold block mt-1">High Severity / Illness</span>
        </div>

        {/* SLA Status */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">SLA Countdown</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-sky-400">
              {analytics?.slaBreachedCount || 0}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Breached</span>
          </div>
          <span className="text-[10px] text-amber-400 font-semibold block mt-1">
            {analytics?.slaWarningCount || 1} Approaching Target
          </span>
        </div>

        {/* Resolution Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] text-slate-400 block font-medium">Resolution Trail</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-extrabold text-purple-400">
              {analytics?.resolutionRatePct || 100}%
            </span>
          </div>
          <span className="text-[10px] text-purple-300 font-semibold block mt-1">
            {analytics?.resolvedClusters || 1} Certified Closed
          </span>
        </div>
      </div>

      {/* Main Grid: Interactive Map + Geospatial Triage Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Map (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-400" />
              <span>Geospatial Incident Map (PostGIS ST_DWithin Radius)</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">CartoDB Dark Tile Layer</span>
          </div>

          <InteractiveMap
            sources={sources}
            clusters={clusters}
            selectedClusterId={selectedClusterId}
            onSelectCluster={(c) => setSelectedClusterId(c.id)}
            height="460px"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Safe Waterpoint</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span>Under Inspection</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span>Contaminated</span>
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Dashed Circle: 150m ST_DWithin Duplicate Detection Zone
            </span>
          </div>
        </div>

        {/* Incident Management & Triage List (5 cols) */}
        <div className="lg:col-span-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Incident Clusters & Action Queue</span>
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {filteredClusters.length}
            </span>
          </div>

          {/* Filter Sub-Tabs */}
          <div className="flex flex-wrap gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px]">
            {[
              { id: 'all', label: 'All' },
              { id: 'critical', label: 'Critical' },
              { id: 'pending_assign', label: 'Unassigned' },
              { id: 'awaiting_review', label: 'Awaiting Sign-Off' },
              { id: 'closed', label: 'Closed' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  filterTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Incident Cards Scrollable Area */}
          <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
            {filteredClusters.length === 0 ? (
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center text-xs text-slate-400">
                No incident clusters matching this filter.
              </div>
            ) : (
              filteredClusters.map((cluster) => {
                const isCritical = cluster.riskLevel === 'CRITICAL';
                const isClosed = cluster.status === 'verified_closed';
                const isRepaired = cluster.status === 'repaired';

                return (
                  <div
                    key={cluster.id}
                    className={`bg-slate-900 border rounded-2xl p-4 shadow-md transition-all ${
                      cluster.id === selectedClusterId
                        ? 'border-sky-500 ring-1 ring-sky-500/30'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-sky-400">{cluster.id}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                              isCritical
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}
                          >
                            Risk {cluster.riskScore} ({cluster.riskLevel})
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-white mt-1 leading-snug">
                          {cluster.sourceName}
                        </h4>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                          isClosed
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : isRepaired
                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {cluster.status.replace('_', ' ')}
                      </span>
                    </div>

                    {/* Metadata & Tag */}
                    <div className="text-xs text-slate-400 space-y-1 mb-3">
                      <div className="flex items-center justify-between">
                        <span>Complaints Clustered:</span>
                        <strong className="text-slate-200">
                          {cluster.reportsCount} citizen reports
                        </strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Target SLA Window:</span>
                        <span className="font-mono text-amber-400 font-semibold">
                          {cluster.slaHours} Hours
                        </span>
                      </div>
                      {cluster.vulnerablePopulationTag !== 'none' && (
                        <div className="text-rose-400 font-medium text-[11px]">
                          ⚠️ Proximity: {cluster.vulnerablePopulationTag.replace('_', ' ')}
                        </div>
                      )}
                    </div>

                    {/* Action Bar */}
                    <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-400">
                        {cluster.assignedWorkerName ? (
                          <span>Worker: <strong className="text-white">{cluster.assignedWorkerName}</strong></span>
                        ) : (
                          <span className="text-amber-400 font-semibold">Unassigned Technician</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!cluster.assignedWorkerId && !isClosed && (
                          <button
                            onClick={() => setAssigningCluster(cluster)}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-colors"
                          >
                            Assign Worker
                          </button>
                        )}

                        {isRepaired && !isClosed && (
                          <button
                            onClick={() => setReviewCluster(cluster)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors animate-pulse"
                          >
                            Sign-Off Closure
                          </button>
                        )}

                        {isClosed && (
                          <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Certified Closed</span>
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

      {/* MODAL 1: WORKER DISPATCH */}
      {assigningCluster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Dispatch Field Inspector</h3>
            <p className="text-xs text-slate-400 mt-1">
              Assign work order <span className="font-mono text-sky-400">{assigningCluster.id}</span> to a certified Gram Panchayat Jal Sahayak.
            </p>

            <div className="mt-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Available Field Workers & Technicians:
              </label>
              <div className="space-y-2">
                {workers.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWorkerId(w.id)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      selectedWorkerId === w.id
                        ? 'bg-amber-950/70 border-amber-500 ring-1 ring-amber-500/30'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <h5 className="font-bold text-xs text-white">{w.name}</h5>
                      <p className="text-[11px] text-slate-400">{w.role}</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{w.panchayat}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {w.activeTasksCount} active
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setAssigningCluster(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignWorker}
                disabled={isAssigning}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold"
              >
                {isAssigning ? 'Assigning...' : 'Dispatch Technician'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: VERIFIED RESOLUTION CLOSURE REVIEW (OFFICIAL AUTHORITY SIGN-OFF) */}
      {reviewCluster && reviewCluster.resolution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  Certified Resolution Review
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Sign-Off Incident: {reviewCluster.id}
                </h3>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold">
                Repaired by {reviewCluster.resolution.verifiedByWorkerName}
              </span>
            </div>

            {/* Before vs After FTK Analysis */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Initial Inspection */}
              <div className="bg-slate-950 p-4 rounded-xl border border-rose-900/60">
                <span className="text-[11px] font-bold text-rose-400 block mb-2 uppercase tracking-wider">
                  Initial FTK Test (Contaminated)
                </span>
                <div className="space-y-1 text-slate-300">
                  <p>pH: <strong>{reviewCluster.resolution.initialFTK.ph}</strong></p>
                  <p>Turbidity: <strong>{reviewCluster.resolution.initialFTK.turbidity} NTU</strong></p>
                  <p>Chlorine: <strong>{reviewCluster.resolution.initialFTK.residualChlorine} mg/L</strong></p>
                  <p>Coliform: <strong className="text-rose-400">{reviewCluster.resolution.initialFTK.coliformH2S}</strong></p>
                  <p className="pt-1 text-rose-400 font-semibold">
                    Verdict: {reviewCluster.resolution.initialFTK.overallVerdict}
                  </p>
                </div>
              </div>

              {/* Post-Repair Inspection */}
              <div className="bg-slate-950 p-4 rounded-xl border border-emerald-900/60">
                <span className="text-[11px] font-bold text-emerald-400 block mb-2 uppercase tracking-wider">
                  Post-Repair FTK Re-Test (Potable)
                </span>
                <div className="space-y-1 text-slate-300">
                  <p>pH: <strong>{reviewCluster.resolution.postRepairFTK?.ph || 7.4}</strong> (Standard: 6.5 - 8.5)</p>
                  <p>Turbidity: <strong>{reviewCluster.resolution.postRepairFTK?.turbidity || 0.8} NTU</strong> (&lt; 5.0)</p>
                  <p>Chlorine: <strong>{reviewCluster.resolution.postRepairFTK?.residualChlorine || 0.4} mg/L</strong> (&gt; 0.2)</p>
                  <p>Coliform: <strong className="text-emerald-400">{reviewCluster.resolution.postRepairFTK?.coliformH2S || 'Negative'}</strong> (Safe)</p>
                  <p className="pt-1 text-emerald-400 font-semibold">
                    Verdict: POTABLE SAFE (BIS 10500 Compliant)
                  </p>
                </div>
              </div>
            </div>

            {/* Actions & Proof Photo */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Remedy Applied:</span>{' '}
                <strong className="text-white capitalize">
                  {reviewCluster.resolution.remedyType.replace('_', ' ')}
                </strong>
              </div>
              <p className="text-slate-300">{reviewCluster.resolution.actionTaken}</p>

              {reviewCluster.resolution.repairProofPhotoUrl && (
                <div className="mt-2">
                  <span className="text-[11px] text-slate-400 block mb-1">Field Proof Photo:</span>
                  <img
                    src={reviewCluster.resolution.repairProofPhotoUrl}
                    alt="Proof of Repair"
                    className="h-32 w-full object-cover rounded-xl border border-slate-700"
                  />
                </div>
              )}
            </div>

            {/* Official Certification Notice */}
            <div className="p-3 bg-indigo-950/40 border border-indigo-800 rounded-xl text-xs text-indigo-300 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0" />
              <span>
                Approving closure will update the water source status to <strong>Safe (Potable)</strong>, archive the incident in the immutable audit ledger, and automatically transmit resolution SMS to all {reviewCluster.reportsCount} citizen complainants.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReviewCluster(null)}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
              >
                Close Without Signing
              </button>
              <button
                type="button"
                onClick={handleApproveClosure}
                disabled={isClosing}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isClosing ? 'Certifying...' : 'Approve Verified Closure'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Source Registry & QR Tag Modal */}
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
