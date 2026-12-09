import React from 'react';
import type { CitizenReport, EquipmentResource, FieldWorker, IncidentCluster, WaterSource } from '../../types';
import { InteractiveMap } from '../InteractiveMap';
import { Card, CardHeader, SegmentedControl, Select } from '../ui';
import { IncidentQueue } from './IncidentQueue';
import type { DateRange, IncidentFilters, StatusFilter } from './useIncidentFilters';

interface IncidentsViewProps {
  filters: IncidentFilters;
  workers: FieldWorker[];
  resources: EquipmentResource[];
  selectedClusterId?: string;
  mapRadiusMeters: number;
  onRadiusChange: (radius: number) => void;
  onSelectCluster: (cluster: IncidentCluster) => void;
  onMapSelectCluster: (cluster: IncidentCluster) => void;
  onSelectSource: (source: WaterSource) => void;
  onSelectReport: (report: CitizenReport) => void;
  onSelectWorker: (worker: FieldWorker) => void;
  onInspect: (cluster: IncidentCluster) => void;
  onDispatch: (cluster: IncidentCluster) => void;
  onCertify: (cluster: IncidentCluster) => void;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'critical', label: 'Critical' },
  { value: 'pending_assign', label: 'Unassigned' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'awaiting_review', label: 'Ready for sign-off' },
  { value: 'closed', label: 'Closed' },
];

export const IncidentsView: React.FC<IncidentsViewProps> = ({
  filters: f,
  workers,
  resources,
  selectedClusterId,
  mapRadiusMeters,
  onRadiusChange,
  onSelectCluster,
  onMapSelectCluster,
  onSelectSource,
  onSelectReport,
  onSelectWorker,
  onInspect,
  onDispatch,
  onCertify,
}) => (
  <div className="flex flex-col gap-6">
    <div className="flex flex-col gap-3">
      <SegmentedControl label="Incident status" options={STATUS_OPTIONS} value={f.statusFilter} onChange={f.setStatusFilter} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
        <Select aria-label="Source type" value={f.sourceType} onChange={(e) => f.setSourceType(e.target.value)}>
          <option value="all">All source types</option>
          <option value="public_tap">Public standpost</option>
          <option value="school_tap">School tap</option>
          <option value="borewell">Borewell</option>
          <option value="handpump">Handpump</option>
          <option value="overhead_tank">Overhead tank</option>
          <option value="community_well">Community well</option>
        </Select>
        <Select aria-label="Source status" value={f.sourceStatus} onChange={(e) => f.setSourceStatus(e.target.value)}>
          <option value="all">All source status</option>
          <option value="safe">Safe</option>
          <option value="under_inspection">Under inspection</option>
          <option value="contaminated">Contaminated</option>
          <option value="maintenance">Maintenance</option>
        </Select>
        <Select aria-label="Date range" value={f.dateRange} onChange={(e) => f.setDateRange(e.target.value as DateRange)}>
          <option value="all">All time</option>
          <option value="24h">Past 24 hours</option>
          <option value="7d">Past 7 days</option>
          <option value="30d">Past 30 days</option>
        </Select>
        <Select aria-label="State" value={f.state} onChange={(e) => f.setState(e.target.value)}>
          <option value="all">All states</option>
          {f.availableStates.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select aria-label="District" value={f.district} onChange={(e) => f.setDistrict(e.target.value)}>
          <option value="all">All districts</option>
          {f.availableDistricts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select aria-label="Gram Panchayat" value={f.panchayat} onChange={(e) => f.setPanchayat(e.target.value)}>
          <option value="all">All panchayats</option>
          {f.availablePanchayats.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-6 lg:h-[720px] lg:grid-cols-12">
      <Card className="flex min-h-0 flex-col gap-4 lg:col-span-7">
        <CardHeader title="Surveillance map" description={`Incident clusters drawn with a ${mapRadiusMeters} m buffer.`} />
        <div className="min-h-0 flex-1">
          <InteractiveMap
            sources={f.filteredSources}
            clusters={f.filteredClusters}
            reports={f.filteredReports}
            workers={workers}
            resources={resources}
            selectedClusterId={selectedClusterId}
            clusterRadiusMeters={mapRadiusMeters}
            onRadiusChange={onRadiusChange}
            onSelectSource={onSelectSource}
            onSelectCluster={onMapSelectCluster}
            onSelectReport={onSelectReport}
            onSelectWorker={onSelectWorker}
            mapClassName="h-[360px] lg:h-auto lg:flex-1"
          />
        </div>
      </Card>

      <Card padded={false} className="flex min-h-0 flex-col lg:col-span-5">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <CardHeader title="Incident queue" description={`${f.filteredClusters.length} in view`} />
        </div>
        <div className="min-h-0 flex-1 p-3 lg:overflow-y-auto">
          <IncidentQueue
            clusters={f.filteredClusters}
            selectedClusterId={selectedClusterId}
            onSelect={onSelectCluster}
            onInspect={onInspect}
            onDispatch={onDispatch}
            onCertify={onCertify}
          />
        </div>
      </Card>
    </div>
  </div>
);
