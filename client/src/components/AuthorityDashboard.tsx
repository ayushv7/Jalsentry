import React, { useState, useEffect } from 'react';
import {
  WaterSource,
  IncidentCluster,
  FieldWorker,
  AnalyticsData,
  WorkerRecommendation,
  EquipmentResource,
  OperationalEscalation,
  WorkerSkill,
  CitizenReport,
} from '../types';
import { api } from '../services/api';
import { InteractiveMap } from './InteractiveMap';
import { SourceRegistryModal } from './SourceRegistryModal';
import { SourceDetailModal } from './SourceDetailModal';
import {
  ShieldAlert,
  Droplets,
  CheckCircle2,
  QrCode,
  FileSpreadsheet,
  MapPin,
  Users,
  BarChart3,
  ChevronRight,
  X,
  Wrench,
  Search,
  AlertTriangle,
  UserPlus,
  Edit2,
  Check,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from './Toast';

interface AuthorityDashboardProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  analytics: AnalyticsData | null;
  onRefreshData: () => void;
  onSourceAdded: (source: WaterSource) => void;
}

type AuthorityViewTab = 'incidents' | 'analytics' | 'assets' | 'personnel';

const ALL_SKILLS: { id: WorkerSkill; label: string }[] = [
  { id: 'ftk_testing', label: 'BIS 10500 FTK Testing' },
  { id: 'chlorination', label: 'Shock Chlorination & Bleach' },
  { id: 'pipeline_repair', label: 'Pipe Joint Welding & Repair' },
  { id: 'pump_replacement', label: 'Mechanical Pump Replacement' },
  { id: 'electrical_pumps', label: 'Electrical Booster Motors' },
];

export const AuthorityDashboard: React.FC<AuthorityDashboardProps> = ({
  sources,
  clusters,
  workers,
  analytics,
  onRefreshData,
  onSourceAdded,
}) => {
  const toast = useToast();

  // Navigation & Filters
  const [activeView, setActiveView] = useState<AuthorityViewTab>('incidents');
  const [filterTab, setFilterTab] = useState<string>('all');
  const [isRegistryOpen, setIsRegistryOpen] = useState<boolean>(false);

  // Intelligent Worker Assignment Modal
  const [assigningCluster, setAssigningCluster] = useState<IncidentCluster | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'FW-101');
  const [recommendations, setRecommendations] = useState<WorkerRecommendation[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState<boolean>(false);
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Operational Resources, Escalations & Citizen Reports
  const [resources, setResources] = useState<EquipmentResource[]>([]);
  const [escalations, setEscalations] = useState<OperationalEscalation[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);

  // Geospatial Map & Source Detail Modal (Requirements 1, 3, 4, 6)
  const [selectedSourceDetailId, setSelectedSourceDetailId] = useState<string | null>(null);
  const [mapRadiusMeters, setMapRadiusMeters] = useState<number>(150);
  const [filterSourceType, setFilterSourceType] = useState<string>('all');
  const [filterSourceStatus, setFilterSourceStatus] = useState<string>('all');
  const [filterVerificationStatus, setFilterVerificationStatus] = useState<string>('all');
  const [filterDateRange, setFilterDateRange] = useState<'all' | '24h' | '7d' | '30d'>('all');

  // Worker Management Modals (Priority 1)
  const [editingWorker, setEditingWorker] = useState<FieldWorker | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editRole, setEditRole] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editPanchayat, setEditPanchayat] = useState<string>('');
  const [editSkills, setEditSkills] = useState<WorkerSkill[]>([]);
  const [editStatus, setEditStatus] = useState<FieldWorker['status']>('available');
  const [isSavingWorker, setIsSavingWorker] = useState<boolean>(false);

  // Add Worker Modal
  const [isAddWorkerOpen, setIsAddWorkerOpen] = useState<boolean>(false);
  const [newWorkerName, setNewWorkerName] = useState<string>('');
  const [newWorkerRole, setNewWorkerRole] = useState<string>('Jal Sahayak (Field Technician)');
  const [newWorkerPhone, setNewWorkerPhone] = useState<string>('+91 9');
  const [newWorkerPanchayat, setNewWorkerPanchayat] = useState<string>('Bagru Rural');
  const [newWorkerSkills, setNewWorkerSkills] = useState<WorkerSkill[]>(['ftk_testing', 'chlorination']);

  // Closure Review Modal
  const [reviewCluster, setReviewCluster] = useState<IncidentCluster | null>(null);
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Incident Detail Inspection
  const [inspectingCluster, setInspectingCluster] = useState<IncidentCluster | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>(undefined);

  // Hierarchy Filters
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedPanchayat, setSelectedPanchayat] = useState<string>('all');
  const [assetSearchQuery, setAssetSearchQuery] = useState<string>('');

  // Load resources, escalations and citizen reports
  const loadIntelligenceData = async () => {
    try {
      const [resList, escList, repList] = await Promise.all([
        api.getResources(),
        api.getEscalations(),
        api.getReports(),
      ]);
      setResources(resList);
      setEscalations(escList);
      setReports(repList);
    } catch {
      // Graceful fallback
    }
  };

  useEffect(() => {
    loadIntelligenceData();
  }, [clusters]);

  const handleOpenAssignModal = async (cluster: IncidentCluster) => {
    setAssigningCluster(cluster);
    setIsLoadingRecs(true);
    try {
      const recs = await api.getWorkerRecommendations(cluster.id);
      setRecommendations(recs);
      if (recs.length > 0) {
        setSelectedWorkerId(recs[0].workerId);
      } else if (workers.length > 0) {
        setSelectedWorkerId(workers[0].id);
      }
    } catch {
      if (workers.length > 0) {
        setSelectedWorkerId(workers[0].id);
      }
    } finally {
      setIsLoadingRecs(false);
    }
  };

  const handleOpenEditWorker = (worker: FieldWorker) => {
    setEditingWorker(worker);
    setEditName(worker.name);
    setEditRole(worker.role);
    setEditPhone(worker.phone);
    setEditPanchayat(worker.panchayat);
    setEditSkills(worker.skills || ['ftk_testing']);
    setEditStatus(worker.status || 'available');
  };

  const handleSaveWorkerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorker || !editName.trim()) return;

    setIsSavingWorker(true);
    try {
      const updated = await api.updateWorker(editingWorker.id, {
        name: editName.trim(),
        role: editRole.trim(),
        phone: editPhone.trim(),
        panchayat: editPanchayat.trim(),
        skills: editSkills,
        status: editStatus,
      });

      toast.success(
        `Authoritative worker record updated for ${updated.name} (${updated.id}). Synchronized throughout application.`,
        'Worker Record Propagated'
      );
      setEditingWorker(null);
      onRefreshData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update worker profile', 'Update Error');
    } finally {
      setIsSavingWorker(false);
    }
  };

  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName.trim() || !newWorkerPhone.trim()) return;

    try {
      const created = await api.createWorker({
        name: newWorkerName.trim(),
        role: newWorkerRole.trim(),
        phone: newWorkerPhone.trim(),
        panchayat: newWorkerPanchayat.trim(),
        skills: newWorkerSkills,
      });

      toast.success(
        `Personnel ${created.id} (${created.name}) registered in Gram Panchayat roster.`,
        'Worker Registered'
      );
      setIsAddWorkerOpen(false);
      setNewWorkerName('');
      onRefreshData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create worker', 'Registration Error');
    }
  };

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
    selectedState !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedPanchayat !== 'all' ||
    filterSourceType !== 'all' ||
    filterSourceStatus !== 'all' ||
    filterVerificationStatus !== 'all';

  const hierarchicalSources = sources.filter((s) => {
    if (selectedState !== 'all' && s.location.state !== selectedState) return false;
    if (selectedDistrict !== 'all' && s.location.district !== selectedDistrict) return false;
    if (selectedPanchayat !== 'all' && s.location.gramPanchayat !== selectedPanchayat) return false;
    if (filterSourceType !== 'all' && s.type !== filterSourceType) return false;
    if (filterSourceStatus !== 'all' && s.status !== filterSourceStatus) return false;
    if (filterVerificationStatus !== 'all') {
      const comp = s.lastFTKResult?.compliance?.toLowerCase();
      if (comp !== filterVerificationStatus.toLowerCase()) return false;
    }
    return true;
  });

  const hierarchicalSourceIds = new Set(hierarchicalSources.map((s) => s.id));

  // Date range cutoff calculation
  const nowTime = Date.now();
  const dateCutoff =
    filterDateRange === '24h'
      ? nowTime - 24 * 3600 * 1000
      : filterDateRange === '7d'
      ? nowTime - 7 * 24 * 3600 * 1000
      : filterDateRange === '30d'
      ? nowTime - 30 * 24 * 3600 * 1000
      : 0;

  const filteredClusters = clusters.filter((c) => {
    if (isHierarchyFiltered && !hierarchicalSourceIds.has(c.sourceId)) return false;
    if (dateCutoff > 0 && new Date(c.createdAt).getTime() < dateCutoff) return false;
    if (filterTab === 'critical') return c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed';
    if (filterTab === 'pending_assign') return !c.assignedWorkerId && c.status !== 'verified_closed';
    if (filterTab === 'in_progress') return ['assigned', 'acknowledged', 'in_progress'].includes(c.status);
    if (filterTab === 'awaiting_review') return c.status === 'repaired';
    if (filterTab === 'closed') return c.status === 'verified_closed';
    return true;
  });

  const filteredReports = reports.filter((r) => {
    if (isHierarchyFiltered && r.sourceId && !hierarchicalSourceIds.has(r.sourceId)) return false;
    if (dateCutoff > 0 && new Date(r.reportedAt).getTime() < dateCutoff) return false;
    return true;
  });

  const handleAssignWorker = async () => {
    if (!assigningCluster || !selectedWorkerId) return;
    setIsAssigning(true);
    try {
      const updated = await api.assignCluster(assigningCluster.id, selectedWorkerId);
      toast.success(
        `Dispatched ${updated.assignedWorkerName} to incident ${assigningCluster.id}.`,
        'Technician Assigned'
      );
      setAssigningCluster(null);
      if (inspectingCluster?.id === assigningCluster.id) {
        setInspectingCluster(null);
      }
      onRefreshData();
    } catch (err: any) {
      toast.error(err.message || 'Worker assignment failed', 'Assignment Error');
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
      toast.success(
        `Incident ${reviewCluster.id} certified closed under BIS 10500 standards. Source marked safe.`,
        'Resolution Certified'
      );
      setReviewCluster(null);
      if (inspectingCluster?.id === reviewCluster.id) {
        setInspectingCluster(null);
      }
      onRefreshData();
    } catch (err: any) {
      toast.error(err.message || 'Closure approval failed', 'Closure Error');
    } finally {
      setIsClosing(false);
    }
  };

  const handleExportCSV = () => {
    window.open('/api/authority/export-csv', '_blank');
  };

  const selectClass =
    'h-8 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-xs text-[#17191F] px-2.5 rounded-lg border-0 focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none transition-colors cursor-pointer font-medium';

  // Compute concise operational metrics
  const activeCount = analytics?.activeClusters ?? clusters.filter((c) => c.status !== 'verified_closed').length;
  const criticalCount = clusters.filter((c) => c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed').length;
  const availableWorkersCount = workers.filter((w) => w.activeTasksCount === 0).length;
  const compliancePct = analytics?.sourceComplianceRatePct ?? 83;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 animate-fade-in">
      {/* ── Top Workspace Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#17191F] tracking-tight">
              District Operations Command Center
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F3F7] text-[#687080] font-semibold">
              LIVE
            </span>
          </div>
          <p className="text-xs text-[#687080] mt-0.5">
            Operational triage, explainable dispatch routing, geospatial surveillance, and verified closures.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsRegistryOpen(true)}
            className="h-8 px-3 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <QrCode className="w-3.5 h-3.5 text-[#3157D5]" />
            <span>Register Asset</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="h-8 px-3 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#16845B]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ── Operational Escalation Alert Strip (Only if active) ─────────── */}
      {escalations.length > 0 && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF7EC] border border-[#F7E0B8] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#B7791F] shrink-0" />
            <span className="text-[#B7791F]">
              <strong>Operational Alert:</strong> {escalations[0].message}
            </span>
          </div>
          <button
            onClick={() => {
              setFilterTab('critical');
              setActiveView('incidents');
            }}
            className="px-2.5 py-1 rounded-md bg-white text-[#B7791F] font-semibold text-[11px] shadow-xs hover:bg-[#FAF4EB] transition-colors shrink-0"
          >
            View Urgent ({escalations.length})
          </button>
        </div>
      )}

      {/* ── Streamlined Operational Navigation & Status Bar ─────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1 border-b border-[#E6E8ED]">
        {/* Main View Tabs (Height 36px) */}
        <div className="flex items-center gap-1 p-0.5 bg-[#F1F3F7] rounded-xl h-9 self-start">
          {[
            { id: 'incidents', label: 'Live Incidents & Map', count: filteredClusters.length, icon: MapPin },
            { id: 'analytics', label: 'JJM Compliance', icon: BarChart3 },
            { id: 'assets', label: 'Asset Inventory', count: sources.length, icon: Droplets },
            { id: 'personnel', label: 'Personnel & Depots', count: workers.length, icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as AuthorityViewTab)}
                className={`flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#3157D5]' : 'text-[#8C93A0]'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-[#3157D5] text-white' : 'bg-[#E5E8EF] text-[#687080]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Compact Operational Telemetry Strip (Saves 120px vertical space) */}
        <div className="flex items-center gap-4 text-xs font-mono text-[#687080] overflow-x-auto py-1">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-[#8C93A0]">Active:</span>
            <span className="font-bold text-[#17191F] tabular-nums">{activeCount}</span>
            {criticalCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#FDE8E9] text-[#C53B42] font-bold">
                {criticalCount} Critical
              </span>
            )}
          </div>
          <span className="text-[#CCD0D8]">•</span>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-[#8C93A0]">Personnel:</span>
            <span className="font-bold text-[#16845B] tabular-nums">{availableWorkersCount}/{workers.length} Ready</span>
          </div>
          <span className="text-[#CCD0D8]">•</span>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-[#8C93A0]">Potability:</span>
            <span className="font-bold text-[#3157D5] tabular-nums">{compliancePct}% Safe</span>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: LIVE INCIDENTS & MAP VIEW                                    */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'incidents' && (
        <div className="space-y-4">
          {/* Sub-filter tabs & Hierarchy Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Filter Pills (Height 32px) */}
            <div className="flex items-center gap-1 p-0.5 bg-[#F1F3F7] rounded-lg text-xs overflow-x-auto">
              {[
                { id: 'all', label: 'All' },
                { id: 'critical', label: 'Critical' },
                { id: 'pending_assign', label: 'Unassigned' },
                { id: 'in_progress', label: 'In Progress' },
                { id: 'awaiting_review', label: 'Sign-Off Ready' },
                { id: 'closed', label: 'Closed' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    filterTab === tab.id
                      ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                      : 'text-[#687080] hover:text-[#17191F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Operational Filters & Administrative Hierarchy (Requirement 6) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Source Type Filter */}
              <select
                value={filterSourceType}
                onChange={(e) => setFilterSourceType(e.target.value)}
                className={selectClass}
                title="Filter by Water Source Type"
              >
                <option value="all">All Source Types</option>
                <option value="public_tap">Public Standpost (JJM Tap)</option>
                <option value="school_tap">School Handpump</option>
                <option value="borewell">Deep Borewell Tap</option>
                <option value="overhead_tank">Overhead Reservoir Tank</option>
                <option value="community_well">Community Open Well</option>
              </select>

              {/* Source Operational Status Filter */}
              <select
                value={filterSourceStatus}
                onChange={(e) => setFilterSourceStatus(e.target.value)}
                className={selectClass}
                title="Filter by Operational Status"
              >
                <option value="all">All Source Status</option>
                <option value="safe">Safe & Potable</option>
                <option value="under_inspection">Under Inspection</option>
                <option value="contaminated">Contaminated</option>
                <option value="maintenance">Maintenance</option>
              </select>

              {/* Date Range Filter */}
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value as any)}
                className={selectClass}
                title="Filter by Date Range"
              >
                <option value="all">All Time</option>
                <option value="24h">Past 24 Hours</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>

              {/* State Dropdown */}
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
                {availableStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              {/* District Dropdown */}
              <select
                value={selectedDistrict}
                onChange={(e) => {
                  setSelectedDistrict(e.target.value);
                  setSelectedPanchayat('all');
                }}
                className={selectClass}
              >
                <option value="all">All Districts</option>
                {availableDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              {/* Panchayat Dropdown */}
              <select
                value={selectedPanchayat}
                onChange={(e) => setSelectedPanchayat(e.target.value)}
                className={selectClass}
              >
                <option value="all">All Panchayats</option>
                {availablePanchayats.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Symmetrical 2-Column: Spatial Map (7 cols) + Actionable Incident Queue (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Map (Height 520px) */}
            <div className="lg:col-span-7 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#687080] px-0.5">
                <span className="font-semibold text-[#17191F] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#3157D5]" />
                  <span>Surveillance & Incident Buffer</span>
                </span>
                <span className="font-mono text-[10px] text-[#8C93A0]">PostGIS {mapRadiusMeters}m Cluster Buffer</span>
              </div>

              <div className="surface-card rounded-xl overflow-hidden shadow-xs">
                <InteractiveMap
                  sources={hierarchicalSources}
                  clusters={filteredClusters}
                  reports={filteredReports}
                  workers={workers}
                  resources={resources}
                  selectedClusterId={selectedClusterId}
                  clusterRadiusMeters={mapRadiusMeters}
                  onRadiusChange={(r) => setMapRadiusMeters(r)}
                  onSelectSource={(s) => setSelectedSourceDetailId(s.id)}
                  onSelectCluster={(c) => {
                    setSelectedClusterId(c.id);
                    setInspectingCluster(c);
                  }}
                  onSelectReport={(r) => {
                    if (r.clusterId) setSelectedClusterId(r.clusterId);
                    if (r.sourceId) setSelectedSourceDetailId(r.sourceId);
                  }}
                  onSelectWorker={(w) => handleOpenEditWorker(w)}
                  height="500px"
                />
              </div>
            </div>

            {/* Right: Operational Queue (Height 520px) */}
            <div className="lg:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#687080] px-0.5">
                <span className="font-semibold text-[#17191F]">Active Incident Queue</span>
                <span className="font-mono text-[11px] text-[#8C93A0]">{filteredClusters.length} in view</span>
              </div>

              <div className="h-[500px] overflow-y-auto space-y-2 pr-1">
                {filteredClusters.length === 0 ? (
                  <div className="surface-card rounded-xl p-8 text-center text-[#687080] text-xs">
                    No active incident clusters match the selected criteria.
                  </div>
                ) : (
                  filteredClusters.map((cluster) => {
                    const isSelected = selectedClusterId === cluster.id;
                    const isClosed = cluster.status === 'verified_closed';
                    const isRepaired = cluster.status === 'repaired';

                    return (
                      <div
                        key={cluster.id}
                        onClick={() => setSelectedClusterId(cluster.id)}
                        className={`p-3.5 rounded-xl text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white ring-2 ring-[#3157D5] shadow-xs'
                            : 'surface-card hover:bg-[#F8F9FB]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono font-bold text-[#3157D5]">{cluster.id}</span>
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
                        <p className="text-[11px] text-[#687080] mt-0.5">
                          {cluster.reportsCount} citizen complaints clustered • SLA: {cluster.slaHours}h
                        </p>

                        <div className="flex flex-wrap items-center gap-1 mt-2">
                          {cluster.issuesSummary.slice(0, 3).map((issue) => (
                            <span
                              key={issue}
                              className="text-[9px] px-1.5 py-0.2 rounded bg-[#F1F3F7] text-[#687080] capitalize font-mono"
                            >
                              {issue.replace(/_/g, ' ')}
                            </span>
                          ))}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#E6E8ED]/50 text-xs">
                          <div className="text-[11px] text-[#687080] truncate max-w-[160px]">
                            {cluster.assignedWorkerName ? (
                              <span className="text-[#17191F] font-medium">{cluster.assignedWorkerName}</span>
                            ) : (
                              <span className="text-[#B7791F] font-medium">Unassigned</span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectingCluster(cluster);
                              }}
                              className="text-[11px] font-semibold text-[#3157D5] hover:underline px-1.5 py-0.5"
                            >
                              Inspect
                            </button>

                            {!cluster.assignedWorkerId && !isClosed && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAssignModal(cluster);
                                }}
                                className="px-2.5 py-1 bg-[#3157D5] text-white rounded-lg text-[11px] font-semibold hover:bg-[#2545B0] transition-colors shadow-xs"
                              >
                                Dispatch
                              </button>
                            )}

                            {isRepaired && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReviewCluster(cluster);
                                }}
                                className="px-2.5 py-1 bg-[#16845B] text-white rounded-lg text-[11px] font-semibold hover:bg-[#126b4a] transition-colors shadow-xs"
                              >
                                Certify
                              </button>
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
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: FIELD PERSONNEL & RESOURCE MANAGEMENT                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'personnel' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6E8ED]/60">
            <div>
              <h3 className="text-base font-bold text-[#17191F]">Personnel Roster & Equipment Depots</h3>
              <p className="text-xs text-[#687080]">
                Authoritative personnel records, certifications, active work orders, and depot availability.
              </p>
            </div>
            <button
              onClick={() => setIsAddWorkerOpen(true)}
              className="h-8 px-3.5 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs self-start sm:self-auto"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register Personnel</span>
            </button>
          </div>

          {/* Workers Roster Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase text-[#687080] font-bold">
              Authoritative Personnel Roster ({workers.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {workers.map((w) => {
                const isAvailable = w.activeTasksCount === 0;
                return (
                  <div key={w.id} className="surface-card rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#3157D5]">{w.id}</span>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              isAvailable ? 'bg-[#EBF7F2] text-[#16845B]' : 'bg-[#FEF7EC] text-[#B7791F]'
                            }`}
                          >
                            {w.status || (isAvailable ? 'available' : 'busy')}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#17191F] mt-0.5">{w.name}</h4>
                        <p className="text-xs text-[#687080]">{w.role}</p>
                      </div>

                      <button
                        onClick={() => handleOpenEditWorker(w)}
                        className="p-1.5 text-[#687080] hover:text-[#3157D5] hover:bg-[#F1F3F7] rounded-lg transition-colors"
                        title="Edit authoritative worker profile"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Skills pills */}
                    <div className="flex flex-wrap gap-1">
                      {(w.skills || ['ftk_testing']).map((skill) => (
                        <span
                          key={skill}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F1F3F7] text-[#687080]"
                        >
                          ✓ {skill.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>

                    <div className="border-t border-[#E6E8ED]/50 pt-2 text-xs text-[#687080] flex items-center justify-between">
                      <span>Panchayat: <strong className="text-[#17191F]">{w.panchayat}</strong></span>
                      <span>Contact: <strong className="text-[#17191F] font-mono">{w.phone}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Equipment Inventory Capacity */}
          <div className="space-y-3 pt-3 border-t border-[#E6E8ED]/60">
            <h4 className="text-xs font-mono uppercase text-[#687080] font-bold">
              Emergency Depot Equipment Inventory ({resources.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {resources.map((res) => {
                const isAvailable = res.status === 'available';
                return (
                  <div key={res.id} className="surface-card rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-[#3157D5]">{res.id}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          isAvailable ? 'bg-[#EBF7F2] text-[#16845B]' : 'bg-[#FEF7EC] text-[#B7791F]'
                        }`}
                      >
                        {res.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#17191F]">{res.name}</p>
                    <p className="text-[11px] text-[#687080]">Depot: {res.location.depotName}</p>
                    {res.allocatedToClusterId && (
                      <p className="text-[10px] font-mono text-[#B7791F]">
                        Allocated: {res.allocatedToClusterId}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: JJM COMPLIANCE ANALYTICS                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'analytics' && (
        <div className="space-y-4">
          <div className="surface-card rounded-xl p-5 space-y-3">
            <div>
              <h3 className="font-bold text-[#17191F] text-base">Jal Jeevan Mission Standard Adherence</h3>
              <p className="text-xs text-[#687080]">
                State-level water quality telemetry metrics and compliance audit according to BIS 10500 : 2012 guidelines.
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#E6E8ED]/70">
              <table className="w-full text-left text-xs text-[#17191F]">
                <thead className="bg-[#F8F9FB] text-[#687080] uppercase font-mono text-[10px] border-b border-[#E6E8ED]/60">
                  <tr>
                    <th className="py-2.5 px-3.5">Water Asset Name</th>
                    <th className="py-2.5 px-3.5">Gram Panchayat</th>
                    <th className="py-2.5 px-3.5">Last Tested</th>
                    <th className="py-2.5 px-3.5">pH (6.5-8.5)</th>
                    <th className="py-2.5 px-3.5">Residual Cl (&gt;0.2)</th>
                    <th className="py-2.5 px-3.5">Coliform (0)</th>
                    <th className="py-2.5 px-3.5">Potability Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E8ED]/40">
                  {sources.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8F9FB] transition-colors">
                      <td className="py-2.5 px-3.5 font-semibold text-[#17191F]">{s.name}</td>
                      <td className="py-2.5 px-3.5 text-[#687080]">{s.location.gramPanchayat}</td>
                      <td className="py-2.5 px-3.5 font-mono text-[#687080]">{s.lastTestedDate || '2026-11-05'}</td>
                      <td className="py-2.5 px-3.5 font-mono">{s.lastFTKResult?.ph ?? 7.2}</td>
                      <td className="py-2.5 px-3.5 font-mono">{s.lastFTKResult?.residualChlorine ?? 0.4} mg/L</td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`font-mono font-bold ${
                            s.lastFTKResult?.coliform === 'Positive' ? 'text-[#C53B42]' : 'text-[#16845B]'
                          }`}
                        >
                          {s.lastFTKResult?.coliform ?? 'Negative'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            s.status === 'safe'
                              ? 'bg-[#EBF7F2] text-[#16845B]'
                              : s.status === 'contaminated'
                              ? 'bg-[#FDE8E9] text-[#C53B42]'
                              : 'bg-[#FEF7EC] text-[#B7791F]'
                          }`}
                        >
                          {s.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: WATER ASSET INVENTORY                                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {activeView === 'assets' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search water points..."
                value={assetSearchQuery}
                onChange={(e) => setAssetSearchQuery(e.target.value)}
                className="w-full bg-[#F1F3F7] rounded-lg px-3 py-1.5 pl-8 text-xs text-[#17191F] placeholder-[#8C93A0] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#3157D5]/20"
              />
              <Search className="w-3.5 h-3.5 text-[#8C93A0] absolute left-2.5 top-2 pointer-events-none" />
            </div>

            <button
              onClick={() => setIsRegistryOpen(true)}
              className="h-8 px-3.5 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Register New Asset</span>
            </button>
          </div>

          <div className="surface-card rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs text-[#17191F]">
              <thead className="bg-[#F8F9FB] text-[#687080] uppercase font-mono text-[10px] border-b border-[#E6E8ED]/60">
                <tr>
                  <th className="py-2.5 px-3.5">Asset ID</th>
                  <th className="py-2.5 px-3.5">Name & Type</th>
                  <th className="py-2.5 px-3.5">Gram Panchayat</th>
                  <th className="py-2.5 px-3.5">Population</th>
                  <th className="py-2.5 px-3.5">Vulnerability</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8ED]/40">
                {sources
                  .filter(
                    (s) =>
                      s.name.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
                      s.id.toLowerCase().includes(assetSearchQuery.toLowerCase())
                  )
                  .map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedSourceDetailId(s.id)}
                      className="hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3.5 font-mono font-bold text-[#3157D5]">{s.id}</td>
                      <td className="py-2.5 px-3.5 font-semibold text-[#17191F]">{s.name}</td>
                      <td className="py-2.5 px-3.5 text-[#687080]">{s.location.gramPanchayat}</td>
                      <td className="py-2.5 px-3.5 font-mono">{s.populationServed.toLocaleString()}</td>
                      <td className="py-2.5 px-3.5 text-[#687080] capitalize">
                        {s.vulnerableFacility === 'none' ? '—' : s.vulnerableFacility.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            s.status === 'safe'
                              ? 'bg-[#EBF7F2] text-[#16845B]'
                              : s.status === 'contaminated'
                              ? 'bg-[#FDE8E9] text-[#C53B42]'
                              : 'bg-[#FEF7EC] text-[#B7791F]'
                          }`}
                        >
                          {s.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedSourceDetailId(s.id)}
                          className="btn-secondary h-6 px-2.5 text-[10px] font-semibold"
                        >
                          Inspect Record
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
      {/* MODAL 1: INTELLIGENT WORKER DISPATCH WITH EXPLAINABLE MATCHING       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {assigningCluster && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4 text-[#17191F]">
            <div className="flex items-start justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div>
                <h3 className="text-base font-bold text-[#17191F]">Dispatch Field Personnel</h3>
                <p className="text-xs text-[#687080] mt-0.5">
                  Order <span className="font-mono text-[#3157D5] font-bold">{assigningCluster.id}</span> at{' '}
                  {assigningCluster.sourceName}
                </p>
              </div>
              <button
                onClick={() => setAssigningCluster(null)}
                className="p-1 rounded-md text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Recommendations List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-0.5">
              {isLoadingRecs ? (
                <div className="p-6 text-center text-xs text-[#687080]">
                  Computing proximity, skill certifications, and active workloads...
                </div>
              ) : recommendations.length > 0 ? (
                recommendations.map((rec, idx) => {
                  const isSelected = selectedWorkerId === rec.workerId;
                  const isTopMatch = idx === 0;
                  return (
                    <div
                      key={rec.workerId}
                      onClick={() => setSelectedWorkerId(rec.workerId)}
                      className={`p-3 rounded-xl cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#F4F6FC] ring-2 ring-[#3157D5] shadow-xs'
                          : 'surface-subtle hover:bg-[#EBEEF4]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#17191F]">{rec.workerName}</span>
                          {isTopMatch && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#EBF7F2] text-[#16845B]">
                              Top Match
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono font-bold text-[#3157D5]">{rec.matchScore}%</span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-[#687080] mt-0.5">
                        <span>{rec.distanceKm} km transit</span>
                        <span>•</span>
                        <span>{rec.workload} active tasks</span>
                      </div>

                      <div className="mt-1.5 space-y-0.5 text-[10px] text-[#687080]">
                        {rec.reasons.slice(0, 2).map((r, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="text-[#16845B]">✓</span>
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                workers.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setSelectedWorkerId(w.id)}
                    className={`w-full p-2.5 rounded-lg text-left flex justify-between ${
                      selectedWorkerId === w.id ? 'bg-[#F4F6FC] ring-2 ring-[#3157D5]' : 'bg-[#F8F9FB]'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-xs text-[#17191F]">{w.name}</p>
                      <p className="text-[11px] text-[#687080]">{w.role}</p>
                    </div>
                    <span className="font-mono text-xs text-[#3157D5]">{w.activeTasksCount} active</span>
                  </button>
                ))
              )}
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#E6E8ED]">
              <button
                type="button"
                onClick={() => setAssigningCluster(null)}
                className="flex-1 h-9 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignWorker}
                disabled={isAssigning}
                className="flex-1 h-9 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs disabled:opacity-50"
              >
                {isAssigning ? 'Dispatching…' : 'Confirm Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: EDIT AUTHORITATIVE WORKER PROFILE (PRIORITY 1)             */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {editingWorker && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4 text-[#17191F]">
            <div className="flex items-start justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div>
                <h3 className="text-base font-bold text-[#17191F]">Edit Personnel Record</h3>
                <p className="text-xs text-[#687080] mt-0.5">
                  ID: <span className="font-mono text-[#3157D5] font-bold">{editingWorker.id}</span>
                </p>
              </div>
              <button
                onClick={() => setEditingWorker(null)}
                className="p-1 rounded-md text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkerProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17191F] mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17191F] mb-1">Designated Role</label>
                <input
                  type="text"
                  required
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#17191F] mb-1">Mobile Contact</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17191F] mb-1">Base Panchayat</label>
                  <input
                    type="text"
                    required
                    value={editPanchayat}
                    onChange={(e) => setEditPanchayat(e.target.value)}
                    className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17191F] mb-1">Domain Skills</label>
                <div className="grid grid-cols-1 gap-1 max-h-32 overflow-y-auto">
                  {ALL_SKILLS.map((skill) => {
                    const isChecked = editSkills.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => {
                          if (isChecked) {
                            setEditSkills(editSkills.filter((s) => s !== skill.id));
                          } else {
                            setEditSkills([...editSkills, skill.id]);
                          }
                        }}
                        className={`p-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                          isChecked ? 'bg-[#F4F6FC] text-[#3157D5] font-semibold' : 'bg-[#F8F9FB] text-[#687080]'
                        }`}
                      >
                        <span>{skill.label}</span>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-[#E6E8ED]">
                <button
                  type="button"
                  onClick={() => setEditingWorker(null)}
                  className="flex-1 h-9 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingWorker}
                  className="flex-1 h-9 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
                >
                  {isSavingWorker ? 'Saving…' : 'Save & Propagate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: REGISTER NEW FIELD PERSONNEL                               */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {isAddWorkerOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4 text-[#17191F]">
            <div className="flex items-start justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div>
                <h3 className="text-base font-bold text-[#17191F]">Register Field Personnel</h3>
                <p className="text-xs text-[#687080] mt-0.5">Register new Jal Sahayak or certified water chemist.</p>
              </div>
              <button
                onClick={() => setIsAddWorkerOpen(false)}
                className="p-1 rounded-md text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorker} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#17191F] mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Deepak Choudhary"
                  value={newWorkerName}
                  onChange={(e) => setNewWorkerName(e.target.value)}
                  className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17191F] mb-1">Role / Designation</label>
                <input
                  type="text"
                  required
                  value={newWorkerRole}
                  onChange={(e) => setNewWorkerRole(e.target.value)}
                  className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#17191F] mb-1">Mobile Contact</label>
                  <input
                    type="text"
                    required
                    value={newWorkerPhone}
                    onChange={(e) => setNewWorkerPhone(e.target.value)}
                    className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17191F] mb-1">Base Panchayat</label>
                  <input
                    type="text"
                    required
                    value={newWorkerPanchayat}
                    onChange={(e) => setNewWorkerPanchayat(e.target.value)}
                    className="w-full bg-[#F8F9FB] rounded-lg px-3 py-2 text-xs text-[#17191F] border border-[#E6E8ED] focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-[#E6E8ED]">
                <button
                  type="button"
                  onClick={() => setIsAddWorkerOpen(false)}
                  className="flex-1 h-9 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
                >
                  Commission Personnel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: INCIDENT INSPECTION DETAILS                                */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {inspectingCluster && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-5 space-y-4 text-[#17191F]">
            <div className="flex items-start justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-bold text-[#3157D5]">{inspectingCluster.id}</span>
                  <span className="text-[#CCD0D8]">|</span>
                  <span
                    className={`font-bold px-2 py-0.2 rounded-full uppercase text-[10px] ${
                      inspectingCluster.riskLevel === 'CRITICAL'
                        ? 'bg-[#FDE8E9] text-[#C53B42]'
                        : 'bg-[#FEF7EC] text-[#B7791F]'
                    }`}
                  >
                    Risk: {inspectingCluster.riskScore}/100 ({inspectingCluster.riskLevel})
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#17191F] mt-1">{inspectingCluster.sourceName}</h3>
              </div>
              <button
                onClick={() => setInspectingCluster(null)}
                className="p-1 rounded-md text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Severity Factor Breakdown */}
            {inspectingCluster.severityFactors && (
              <div className="p-3.5 rounded-xl bg-[#F8F9FB] space-y-1.5 text-xs border border-[#E6E8ED]">
                <span className="font-bold text-[#17191F] block">Multi-Factor Severity Breakdown:</span>
                <p className="text-[11px] text-[#687080] leading-relaxed">
                  {inspectingCluster.severityFactors.explanation}
                </p>
              </div>
            )}

            {/* Audit Trail */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase text-[#687080] font-mono">
                Accountable Audit Trail ({inspectingCluster.auditTrail.length} Steps)
              </h4>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {inspectingCluster.auditTrail.map((step, idx) => (
                  <div key={idx} className="surface-subtle p-2.5 rounded-lg text-xs space-y-0.5">
                    <div className="flex justify-between font-mono text-[10px] text-[#687080]">
                      <span className="font-bold text-[#3157D5]">
                        Step {step.step}: {step.title}
                      </span>
                      <span>{step.timestamp.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="text-xs text-[#17191F]">{step.detail}</p>
                    <p className="text-[10px] text-[#8C93A0]">Actor: {step.actor}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#E6E8ED]">
              {!inspectingCluster.assignedWorkerId && inspectingCluster.status !== 'verified_closed' && (
                <button
                  type="button"
                  onClick={() => {
                    handleOpenAssignModal(inspectingCluster);
                  }}
                  className="flex-1 h-9 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
                >
                  Dispatch Field Personnel
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectingCluster(null)}
                className="px-4 h-9 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODAL 5: CERTIFIED RESOLUTION SIGN-OFF REVIEW                       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {reviewCluster && reviewCluster.resolution && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-5 space-y-4 text-[#17191F]">
            <div className="flex items-start justify-between pb-2.5 border-b border-[#E6E8ED]">
              <div>
                <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-[#EBF7F2] text-[#16845B] font-bold">
                  POTABILITY VERIFIED
                </span>
                <h3 className="text-base font-bold text-[#17191F] mt-1">Review & Sign-Off Resolution</h3>
                <p className="text-xs text-[#687080]">
                  Verified by Inspector: <strong className="text-[#17191F]">{reviewCluster.resolution.verifiedByWorkerName}</strong>
                </p>
              </div>
              <button
                onClick={() => setReviewCluster(null)}
                className="p-1 rounded-md text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8F9FB] space-y-2 text-xs border border-[#E6E8ED]">
              <div>
                <span className="text-[#687080]">Remedy Applied:</span>{' '}
                <strong className="text-[#17191F] capitalize">{reviewCluster.resolution.remedyType.replace(/_/g, ' ')}</strong>
              </div>
              <div>
                <span className="text-[#687080]">Notes:</span>{' '}
                <span className="text-[#17191F]">{reviewCluster.resolution.notes}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#E6E8ED]">
              <button
                type="button"
                onClick={() => setReviewCluster(null)}
                className="flex-1 h-9 bg-[#F1F3F7] hover:bg-[#E6E8ED] text-[#17191F] text-xs font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApproveClosure}
                disabled={isClosing}
                className="flex-1 h-9 bg-[#16845B] hover:bg-[#126b4a] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isClosing ? 'Certifying…' : 'Approve Certified Closure'}</span>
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

      {/* Authoritative Source Detail Interaction Modal (Requirement 4) */}
      <SourceDetailModal
        sourceId={selectedSourceDetailId}
        onClose={() => setSelectedSourceDetailId(null)}
        onSelectCluster={(clusterId) => {
          setSelectedClusterId(clusterId);
          const found = clusters.find((c) => c.id === clusterId);
          if (found) setInspectingCluster(found);
        }}
      />
    </div>
  );
};
