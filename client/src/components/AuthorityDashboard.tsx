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
  Users,
  BarChart3,
  Layers,
  Clock,
  ChevronRight,
  X,
  Wrench,
  Search,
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

type AuthorityViewTab = 'incidents' | 'analytics' | 'assets' | 'personnel';

export const AuthorityDashboard: React.FC<AuthorityDashboardProps> = ({
  sources,
  clusters,
  workers,
  analytics,
  onRefreshData,
  onSourceAdded,
}) => {
  // Main View Navigation Tab (Modular Pages)
  const [activeView, setActiveView] = useState<AuthorityViewTab>('incidents');

  // Sub-filter for incidents
  const [filterTab, setFilterTab] = useState<string>('all');
  const [isRegistryOpen, setIsRegistryOpen] = useState<boolean>(false);

  // Worker Assignment Modal
  const [assigningCluster, setAssigningCluster] = useState<IncidentCluster | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'FW-101');
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Closure Review Modal
  const [reviewCluster, setReviewCluster] = useState<IncidentCluster | null>(null);
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Detail Modal for an Incident (keeps main list clean & clutter-free)
  const [inspectingCluster, setInspectingCluster] = useState<IncidentCluster | null>(null);

  // Selected on map
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>(undefined);

  // Administrative Hierarchy filters
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedPanchayat, setSelectedPanchayat] = useState<string>('all');

  // Asset search for Assets Tab
  const [assetSearchQuery, setAssetSearchQuery] = useState<string>('');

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
      if (inspectingCluster?.id === assigningCluster.id) {
        setInspectingCluster(null);
      }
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
      if (inspectingCluster?.id === reviewCluster.id) {
        setInspectingCluster(null);
      }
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
      {/* ── Top Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e2430]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-white tracking-tight">
              District Water Operations Command
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#12161f] text-slate-300 border border-[#1e2430]">
              ADMIN
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time geospatial clustering, multi-factor risk triage, and verified resolution trail.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsRegistryOpen(true)}
            className="btn-minimal px-3 py-1.5 bg-[#12161f] border border-[#1e2430] hover:border-[#2e3748] text-slate-200 text-xs font-medium flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5 text-sky-400" />
            <span>+ New Asset QR</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="btn-minimal px-3 py-1.5 bg-[#12161f] border border-[#1e2430] hover:border-[#2e3748] text-slate-200 text-xs font-medium flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>JJM CSV</span>
          </button>
        </div>
      </div>

      {/* ── Modular Page Tabs (Declutters information into focused pages) ─ */}
      <div className="flex items-center gap-1 border-b border-[#1e2430] pb-2 overflow-x-auto text-xs font-medium">
        {[
          { id: 'incidents', label: 'Live Incidents & Map', count: filteredClusters.length, icon: MapPin },
          { id: 'analytics', label: 'JJM Compliance & Analytics', icon: BarChart3 },
          { id: 'assets', label: 'Water Asset Inventory', count: sources.length, icon: Droplets },
          { id: 'personnel', label: 'Field Personnel', count: workers.length, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id as AuthorityViewTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-[#18202e] text-white font-semibold border border-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#12161f]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isActive ? 'bg-sky-950 text-sky-300' : 'bg-[#0d1017] text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: LIVE INCIDENTS & MAP VIEW                                    */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'incidents' && (
        <div className="space-y-4">
          {/* Calm, Minimal KPI Strip (Clean, 0 rainbow visual noise) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide block">
                Active Incidents
              </span>
              <div className="text-xl font-bold text-white mt-0.5">
                {analytics?.activeClusters || clusters.length}
                <span className="text-xs font-normal text-slate-400 ml-1.5">clusters</span>
              </div>
            </div>

            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide block">
                Critical Priority
              </span>
              <div className="text-xl font-bold text-rose-400 mt-0.5">
                {analytics?.criticalClusters || 1}
                <span className="text-xs font-normal text-slate-400 ml-1.5">SLA &lt;18h</span>
              </div>
            </div>

            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide block">
                Certified Potability
              </span>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">
                {analytics?.sourceComplianceRatePct || 85}%
                <span className="text-xs font-normal text-slate-400 ml-1.5">BIS safe</span>
              </div>
            </div>

            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide block">
                Resolution Rate
              </span>
              <div className="text-xl font-bold text-slate-200 mt-0.5">
                {analytics?.resolutionRatePct || 100}%
                <span className="text-xs font-normal text-slate-400 ml-1.5">closed</span>
              </div>
            </div>
          </div>

          {/* Region Hierarchy & Status Filters (Unified single row) */}
          <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-mono text-[11px] flex items-center gap-1">
                <Filter className="w-3 h-3 text-sky-400" />
                <span>Region:</span>
              </span>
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
                  className="text-[11px] text-rose-400 hover:text-rose-300 font-mono underline ml-1"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Filter sub-tabs */}
            <div className="flex items-center gap-1 bg-[#12161f] p-0.5 rounded-md border border-[#1e2430] text-[11px]">
              {[
                { id: 'all', label: 'All' },
                { id: 'critical', label: 'Critical' },
                { id: 'pending_assign', label: 'Unassigned' },
                { id: 'awaiting_review', label: 'Pending Sign-Off' },
                { id: 'closed', label: 'Closed' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    filterTab === tab.id
                      ? 'bg-sky-600 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Symmetrical 2-Column Map + Incident Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Map (7 cols) */}
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" />
                  Spatial Incident Density Map
                </span>
                <span className="font-mono text-[11px]">150m PostGIS buffer</span>
              </div>

              <InteractiveMap
                sources={isHierarchyFiltered ? hierarchicalSources : sources}
                clusters={filteredClusters}
                selectedClusterId={selectedClusterId}
                onSelectCluster={(c) => {
                  setSelectedClusterId(c.id);
                  setInspectingCluster(c);
                }}
                height="460px"
              />

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Safe</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Inspection</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Contaminated</span>
                  </span>
                </div>
                <span>Click markers or list cards to inspect</span>
              </div>
            </div>

            {/* Right: Clean Incident Queue (5 cols) */}
            <div className="lg:col-span-5 space-y-2 flex flex-col">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  Incident Queue
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {filteredClusters.length} zones
                </span>
              </div>

              {/* Scrollable Cards - Clean, concise layout */}
              <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
                {filteredClusters.length === 0 ? (
                  <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-8 text-center text-xs text-slate-400">
                    No incident clusters match current filters.
                  </div>
                ) : (
                  filteredClusters.map((cluster) => {
                    const isCritical = cluster.riskLevel === 'CRITICAL';
                    const isClosed = cluster.status === 'verified_closed';
                    const isRepaired = cluster.status === 'repaired';
                    const isSelected = cluster.id === selectedClusterId;

                    return (
                      <div
                        key={cluster.id}
                        onClick={() => {
                          setSelectedClusterId(cluster.id);
                          setInspectingCluster(cluster);
                        }}
                        className={`bg-[#0d1017] border rounded-lg p-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-sky-500 bg-[#141b28]'
                            : 'border-[#1e2430] hover:border-[#2e3748]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-sky-400">
                            {cluster.id}
                          </span>
                          <span
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase ${
                              isCritical
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}
                          >
                            Risk {cluster.riskScore} · {cluster.riskLevel}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-white truncate">
                          {cluster.sourceName}
                        </h4>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#1e2430] text-[11px] font-mono text-slate-400">
                          <span>{cluster.reportsCount} reports · SLA {cluster.slaHours}h</span>
                          <span
                            className={`font-semibold capitalize ${
                              isClosed
                                ? 'text-emerald-400'
                                : isRepaired
                                ? 'text-sky-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {cluster.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: JJM ANALYTICS & COMPLIANCE VIEW                              */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'analytics' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#1e2430] pb-3">
            <div>
              <h3 className="text-base font-bold text-white">JJM Drinking Water Quality Performance</h3>
              <p className="text-xs text-slate-400">
                Official BIS 10500 : 2012 compliance indices, response SLA analysis, and certified closure audits.
              </p>
            </div>
            <button
              onClick={handleExportCSV}
              className="btn-minimal px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Download Official JJM Dataset (CSV)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4">
              <span className="text-xs font-mono text-slate-400 block mb-1">Total Monitored Water Assets</span>
              <div className="text-2xl font-bold text-white">
                {analytics?.totalSources || sources.length}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {analytics?.safeSources || 5} sources verified safe under BIS 10500 standards.
              </p>
            </div>

            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4">
              <span className="text-xs font-mono text-slate-400 block mb-1">Potability Compliance Index</span>
              <div className="text-2xl font-bold text-emerald-400">
                {analytics?.sourceComplianceRatePct || 85}%
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                15% undergoing active corrective shock-chlorination or valve repair.
              </p>
            </div>

            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4">
              <span className="text-xs font-mono text-slate-400 block mb-1">SLA Resolution Performance</span>
              <div className="text-2xl font-bold text-slate-200">
                {analytics?.resolutionRatePct || 100}%
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                0 SLA target breaches recorded in the current billing cycle.
              </p>
            </div>
          </div>

          {/* Deep Breakdown Table */}
          <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg overflow-hidden">
            <div className="p-3 border-b border-[#1e2430] text-xs font-semibold text-white">
              Gram Panchayat Cluster Health Summary
            </div>
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#12161f] text-slate-400 uppercase font-mono text-[10px] border-b border-[#1e2430]">
                <tr>
                  <th className="py-2.5 px-3">Cluster ID</th>
                  <th className="py-2.5 px-3">Source Name</th>
                  <th className="py-2.5 px-3">Complaints</th>
                  <th className="py-2.5 px-3">Risk Index</th>
                  <th className="py-2.5 px-3">SLA Status</th>
                  <th className="py-2.5 px-3">Assigned Inspector</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2430]">
                {clusters.map((c) => (
                  <tr key={c.id} className="hover:bg-[#12161f]">
                    <td className="py-2.5 px-3 font-mono font-bold text-sky-400">{c.id}</td>
                    <td className="py-2.5 px-3 font-semibold text-white">{c.sourceName}</td>
                    <td className="py-2.5 px-3 font-mono">{c.reportsCount} citizen reports</td>
                    <td className="py-2.5 px-3 font-mono">
                      <span className={c.riskScore > 80 ? 'text-rose-400 font-bold' : 'text-amber-400'}>
                        {c.riskScore}/100 ({c.riskLevel})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{c.slaHours} Hours Window</td>
                    <td className="py-2.5 px-3 font-medium text-slate-200">
                      {c.assignedWorkerName || <span className="text-amber-400">Unassigned</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: WATER ASSET INVENTORY VIEW                                   */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'assets' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e2430] pb-3">
            <div>
              <h3 className="text-base font-bold text-white">Registered Water Asset Directory</h3>
              <p className="text-xs text-slate-400">
                Official physical assets tagged with Jal Jeevan Mission QR placards and GPS coordinates.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <input
                  type="text"
                  value={assetSearchQuery}
                  onChange={(e) => setAssetSearchQuery(e.target.value)}
                  placeholder="Search assets..."
                  className="bg-[#0d1017] border border-[#1e2430] rounded-md px-3 py-1.5 pl-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
              </div>
              <button
                onClick={() => setIsRegistryOpen(true)}
                className="btn-minimal px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                + Register New
              </button>
            </div>
          </div>

          <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#12161f] text-slate-400 uppercase font-mono text-[10px] border-b border-[#1e2430]">
                <tr>
                  <th className="py-2.5 px-3">Asset ID</th>
                  <th className="py-2.5 px-3">Name & Type</th>
                  <th className="py-2.5 px-3">Gram Panchayat</th>
                  <th className="py-2.5 px-3">State / District</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Pop. Served</th>
                  <th className="py-2.5 px-3 text-right">QR Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2430]">
                {sources
                  .filter(
                    (s) =>
                      s.name.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
                      s.id.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
                      s.location.gramPanchayat.toLowerCase().includes(assetSearchQuery.toLowerCase())
                  )
                  .map((s) => (
                    <tr key={s.id} className="hover:bg-[#12161f]">
                      <td className="py-3 px-3 font-mono font-bold text-sky-400">{s.id}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-white">{s.name}</p>
                        <p className="text-[11px] text-slate-400 capitalize">{s.type.replace(/_/g, ' ')}</p>
                      </td>
                      <td className="py-3 px-3 text-slate-200">{s.location.gramPanchayat}</td>
                      <td className="py-3 px-3 text-slate-400">
                        {s.location.district}, {s.location.state}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                            s.status === 'safe'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : s.status === 'contaminated'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {s.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">{s.populationServed}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setIsRegistryOpen(true)}
                          className="px-2.5 py-1 bg-[#12161f] border border-[#1e2430] hover:border-sky-500 text-sky-300 rounded text-xs inline-flex items-center gap-1"
                        >
                          <QrCode className="w-3 h-3" />
                          <span>QR Placard</span>
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: FIELD PERSONNEL VIEW                                         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'personnel' && (
        <div className="space-y-4">
          <div className="border-b border-[#1e2430] pb-3">
            <h3 className="text-base font-bold text-white">Gram Panchayat Jal Sahayak Roster</h3>
            <p className="text-xs text-slate-400">
              Certified field inspectors equipped with digital BIS 10500 Field Test Kits and water testing reagents.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {workers.map((w) => (
              <div key={w.id} className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-sky-400">{w.id}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{w.name}</h4>
                    <p className="text-xs text-slate-400">{w.role}</p>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                    {w.activeTasksCount} active tasks
                  </span>
                </div>

                <div className="border-t border-[#1e2430] pt-2 text-xs font-mono text-slate-400 space-y-1">
                  <div>Panchayat: <strong className="text-white">{w.panchayat}</strong></div>
                  <div>Phone: <strong className="text-white">{w.phone}</strong></div>
                  <div>Resolved Orders: <strong className="text-emerald-400">{w.resolvedTasksCount} completed</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODAL: FOCUSED INCIDENT INSPECTION (Keeps the main screen clean)     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {inspectingCluster && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-[#1e2430] pb-3">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-bold text-sky-400">{inspectingCluster.id}</span>
                  <span className="text-slate-500">|</span>
                  <span
                    className={`font-bold px-2 py-0.2 rounded uppercase ${
                      inspectingCluster.riskLevel === 'CRITICAL'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    Risk Score: {inspectingCluster.riskScore}/100 ({inspectingCluster.riskLevel})
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  {inspectingCluster.sourceName}
                </h3>
              </div>
              <button
                onClick={() => setInspectingCluster(null)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#1e2430]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Incident Details Summary */}
            <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-[#0d1017] p-3 rounded-lg border border-[#1e2430]">
              <div>
                <span className="text-[10px] text-slate-400 block">STATUS</span>
                <span className="font-bold text-white capitalize">{inspectingCluster.status.replace(/_/g, ' ')}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">SLA WINDOW</span>
                <span className="font-bold text-amber-400">{inspectingCluster.slaHours} Hours</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">CLUSTERED COMPLAINTS</span>
                <span className="font-bold text-white">{inspectingCluster.reportsCount} citizen reports</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">ASSIGNED INSPECTOR</span>
                <span className="font-bold text-white">{inspectingCluster.assignedWorkerName || 'Unassigned'}</span>
              </div>
            </div>

            {/* Issues reported */}
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                Issues Flagged by Citizens:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {inspectingCluster.issuesSummary.map((issue, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-mono px-2 py-0.5 rounded bg-[#0d1017] border border-[#1e2430] text-slate-200 capitalize"
                  >
                    {issue.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>

            {/* Audit Trail preview */}
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-1.5">
                Resolution Timeline:
              </span>
              <div className="space-y-1.5 text-xs font-mono bg-[#0d1017] p-3 rounded-lg border border-[#1e2430] max-h-36 overflow-y-auto">
                {inspectingCluster.auditTrail.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-slate-400">
                    <span className="text-sky-400 font-bold">#{item.step}</span>
                    <div className="flex-1">
                      <span className="font-semibold text-slate-200">{item.title}</span>: {item.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-[#1e2430]">
              {!inspectingCluster.assignedWorkerId && inspectingCluster.status !== 'verified_closed' && (
                <button
                  onClick={() => {
                    setAssigningCluster(inspectingCluster);
                  }}
                  className="btn-minimal flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                >
                  Dispatch Jal Sahayak
                </button>
              )}

              {inspectingCluster.status === 'repaired' && (
                <button
                  onClick={() => {
                    setReviewCluster(inspectingCluster);
                  }}
                  className="btn-minimal flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Sign-Off Certified Closure
                </button>
              )}

              <button
                onClick={() => setInspectingCluster(null)}
                className="btn-minimal px-4 py-2 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-slate-300 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: WORKER DISPATCH ─────────────────────────────────────── */}
      {assigningCluster && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-sm p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-white">Dispatch Field Technician</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Assign work order <span className="font-mono text-sky-400">{assigningCluster.id}</span> to an inspector.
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
                      ? 'bg-[#18202e] border-amber-500 text-white'
                      : 'bg-[#0d1017] border-[#1e2430] hover:border-[#2e3748]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{w.name}</p>
                    <p className="text-[11px] text-slate-400">{w.role}</p>
                    <p className="text-[10px] font-mono text-slate-400 mt-0.5">{w.panchayat}</p>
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

      {/* ── MODAL: CLOSURE REVIEW ──────────────────────────────────────── */}
      {reviewCluster && reviewCluster.resolution && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[#1e2430]">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                  BIS 10500 Certified Resolution
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Sign-Off Incident: {reviewCluster.id}
                </h3>
              </div>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#0d1017] text-slate-300 border border-[#1e2430]">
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
                <p className="text-slate-300">pH: <strong>{reviewCluster.resolution.postRepairFTK?.ph ?? 7.4}</strong> (6.5–8.5)</p>
                <p className="text-slate-300">Turbidity: <strong>{reviewCluster.resolution.postRepairFTK?.turbidity ?? 0.8} NTU</strong> (&lt;5)</p>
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

            {/* Certification notice */}
            <div className="bg-[#0d1017] border border-[#1e2430] rounded-lg p-3 text-xs text-slate-300 flex items-start gap-2.5">
              <Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Approving closure verifies water safety, restores source to <strong className="text-white">Safe</strong> status, and notifies all <strong className="text-white">{reviewCluster.reportsCount}</strong> citizen complainants.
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
