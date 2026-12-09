import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { AlertTriangle, BarChart3, Droplets, FileSpreadsheet, MapPin, QrCode, Users } from 'lucide-react';
import type {
  AnalyticsData,
  CitizenReport,
  EquipmentResource,
  FieldWorker,
  IncidentCluster,
  OperationalEscalation,
  WaterSource,
} from '../../types';
import { api } from '../../services/api';
import { Badge, Button, Callout, PageHeader, SegmentedControl, StatTile } from '../ui';
import { useToast } from '../Toast';
import { AssetsView } from './AssetsView';
import { ComplianceView } from './ComplianceView';
import { DispatchModal } from './DispatchModal';
import { IncidentsView } from './IncidentsView';
import { InspectModal, ReviewModal } from './ClusterModals';
import { PersonnelView } from './PersonnelView';
import { SourceDetailModal } from './SourceDetailModal';
import { SourceRegistryModal } from './SourceRegistryModal';
import { useIncidentFilters } from './useIncidentFilters';
import { WorkerFormModal } from './WorkerFormModal';

interface AuthorityDashboardProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  analytics: AnalyticsData | null;
  onRefreshData: () => void;
  onSourceAdded: (source: WaterSource) => void;
}

type ViewTab = 'incidents' | 'analytics' | 'assets' | 'personnel';

export const AuthorityDashboard: React.FC<AuthorityDashboardProps> = ({
  sources,
  clusters,
  workers,
  analytics,
  onRefreshData,
  onSourceAdded,
}) => {
  const toast = useToast();
  const [activeView, setActiveView] = useState<ViewTab>('incidents');
  const [isRegistryOpen, setIsRegistryOpen] = useState(false);
  const [resources, setResources] = useState<EquipmentResource[]>([]);
  const [escalations, setEscalations] = useState<OperationalEscalation[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [mapRadiusMeters, setMapRadiusMeters] = useState(150);
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>();
  const [sourceDetailId, setSourceDetailId] = useState<string | null>(null);
  const [assigningCluster, setAssigningCluster] = useState<IncidentCluster | null>(null);
  const [inspectingCluster, setInspectingCluster] = useState<IncidentCluster | null>(null);
  const [reviewCluster, setReviewCluster] = useState<IncidentCluster | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [workerForm, setWorkerForm] = useState<{ mode: 'create' | 'edit'; worker?: FieldWorker } | null>(null);

  const filters = useIncidentFilters(sources, clusters, reports);

  useEffect(() => {
    Promise.all([api.getResources(), api.getEscalations(), api.getReports()])
      .then(([res, esc, reps]) => {
        setResources(res);
        setEscalations(esc);
        setReports(reps);
      })
      .catch(() => undefined);
  }, [clusters]);

  const handleApproveClosure = async () => {
    if (!reviewCluster) return;
    setIsClosing(true);
    try {
      await api.verifyAndCloseCluster(reviewCluster.id, 'District Water Quality Officer');
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 }, disableForReducedMotion: true });
      toast.success(`Incident ${reviewCluster.id} closed under BIS 10500. Source marked safe.`, 'Closure certified');
      if (inspectingCluster?.id === reviewCluster.id) setInspectingCluster(null);
      setReviewCluster(null);
      onRefreshData();
    } catch (err: any) {
      toast.error(err.message || 'Closure approval failed', 'Closure error');
    } finally {
      setIsClosing(false);
    }
  };

  const activeCount = analytics?.activeClusters ?? clusters.filter((c) => c.status !== 'verified_closed').length;
  const criticalCount = clusters.filter((c) => c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed').length;
  const readyWorkers = workers.filter((w) => w.activeTasksCount === 0).length;
  const compliancePct = analytics?.sourceComplianceRatePct;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="District Command Center"
        badge={<Badge variant="success">Live</Badge>}
        description="Triage incidents, dispatch field teams and certify closures."
        actions={
          <>
            <Button icon={QrCode} onClick={() => setIsRegistryOpen(true)}>
              Register asset
            </Button>
            <Button icon={FileSpreadsheet} onClick={() => window.open('/api/authority/export-csv', '_blank')}>
              Export CSV
            </Button>
          </>
        }
      />

      {escalations.length > 0 && (
        <Callout
          tone="warning"
          icon={AlertTriangle}
          title="Operational alert"
          action={
            <Button
              size="sm"
              onClick={() => {
                filters.setStatusFilter('critical');
                setActiveView('incidents');
              }}
            >
              View urgent ({escalations.length})
            </Button>
          }
        >
          {escalations[0].message}
        </Callout>
      )}

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Active" value={activeCount} hint={`${criticalCount} critical`} tone={criticalCount > 0 ? 'danger' : 'default'} />
        <StatTile label="Personnel" value={`${readyWorkers}/${workers.length}`} hint="ready" tone="success" />
        <StatTile label="Potability" value={compliancePct !== undefined ? `${compliancePct}%` : '—'} hint="sources safe" tone="primary" />
      </div>

      <SegmentedControl
        label="Command Center views"
        value={activeView}
        onChange={setActiveView}
        options={[
          { value: 'incidents', label: 'Live incidents', icon: MapPin, count: filters.filteredClusters.length },
          { value: 'analytics', label: 'Compliance', icon: BarChart3 },
          { value: 'assets', label: 'Assets', icon: Droplets, count: sources.length },
          { value: 'personnel', label: 'Personnel', icon: Users, count: workers.length },
        ]}
      />

      {activeView === 'incidents' && (
        <IncidentsView
          filters={filters}
          workers={workers}
          resources={resources}
          selectedClusterId={selectedClusterId}
          mapRadiusMeters={mapRadiusMeters}
          onRadiusChange={setMapRadiusMeters}
          onSelectCluster={(c) => setSelectedClusterId(c.id)}
          onMapSelectCluster={(c) => {
            setSelectedClusterId(c.id);
            setInspectingCluster(c);
          }}
          onSelectSource={(s) => setSourceDetailId(s.id)}
          onSelectReport={(r) => {
            if (r.clusterId) setSelectedClusterId(r.clusterId);
            if (r.sourceId) setSourceDetailId(r.sourceId);
          }}
          onSelectWorker={(w) => setWorkerForm({ mode: 'edit', worker: w })}
          onInspect={setInspectingCluster}
          onDispatch={setAssigningCluster}
          onCertify={setReviewCluster}
        />
      )}
      {activeView === 'analytics' && <ComplianceView sources={sources} />}
      {activeView === 'assets' && (
        <AssetsView sources={sources} onRegister={() => setIsRegistryOpen(true)} onOpenSource={setSourceDetailId} />
      )}
      {activeView === 'personnel' && (
        <PersonnelView
          workers={workers}
          resources={resources}
          onAddWorker={() => setWorkerForm({ mode: 'create' })}
          onEditWorker={(w) => setWorkerForm({ mode: 'edit', worker: w })}
        />
      )}

      <InspectModal
        cluster={inspectingCluster}
        onClose={() => setInspectingCluster(null)}
        onDispatch={(c) => {
          setInspectingCluster(null);
          setAssigningCluster(c);
        }}
      />
      <DispatchModal
        cluster={assigningCluster}
        workers={workers}
        onClose={() => setAssigningCluster(null)}
        onAssigned={() => {
          setAssigningCluster(null);
          onRefreshData();
        }}
      />
      <ReviewModal cluster={reviewCluster} isClosing={isClosing} onClose={() => setReviewCluster(null)} onApprove={handleApproveClosure} />
      <WorkerFormModal
        mode={workerForm?.mode ?? null}
        worker={workerForm?.worker}
        onClose={() => setWorkerForm(null)}
        onSaved={() => {
          setWorkerForm(null);
          onRefreshData();
        }}
      />
      <SourceRegistryModal sources={sources} isOpen={isRegistryOpen} onClose={() => setIsRegistryOpen(false)} onSourceAdded={onSourceAdded} />
      <SourceDetailModal sourceId={sourceDetailId} onClose={() => setSourceDetailId(null)} />
    </div>
  );
};
