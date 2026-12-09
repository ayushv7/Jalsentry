import { useState } from 'react';
import type { CitizenReport, IncidentCluster, WaterSource } from '../../types';

export type StatusFilter = 'all' | 'critical' | 'pending_assign' | 'in_progress' | 'awaiting_review' | 'closed';
export type DateRange = 'all' | '24h' | '7d' | '30d';

const unique = (values: string[]) => Array.from(new Set(values)).sort();

const RANGE_HOURS: Record<DateRange, number> = { all: 0, '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };

export function useIncidentFilters(sources: WaterSource[], clusters: IncidentCluster[], reports: CitizenReport[]) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sourceType, setSourceType] = useState('all');
  const [sourceStatus, setSourceStatus] = useState('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [state, setStateValue] = useState('all');
  const [district, setDistrictValue] = useState('all');
  const [panchayat, setPanchayat] = useState('all');

  const setState = (value: string) => {
    setStateValue(value);
    setDistrictValue('all');
    setPanchayat('all');
  };
  const setDistrict = (value: string) => {
    setDistrictValue(value);
    setPanchayat('all');
  };

  const inState = (s: WaterSource) => state === 'all' || s.location.state === state;
  const inDistrict = (s: WaterSource) => district === 'all' || s.location.district === district;

  const availableStates = unique(sources.map((s) => s.location.state));
  const availableDistricts = unique(sources.filter(inState).map((s) => s.location.district));
  const availablePanchayats = unique(sources.filter((s) => inState(s) && inDistrict(s)).map((s) => s.location.gramPanchayat));

  const isHierarchyFiltered =
    state !== 'all' || district !== 'all' || panchayat !== 'all' || sourceType !== 'all' || sourceStatus !== 'all';

  const filteredSources = sources.filter(
    (s) =>
      inState(s) &&
      inDistrict(s) &&
      (panchayat === 'all' || s.location.gramPanchayat === panchayat) &&
      (sourceType === 'all' || s.type === sourceType) &&
      (sourceStatus === 'all' || s.status === sourceStatus)
  );
  const sourceIds = new Set(filteredSources.map((s) => s.id));

  const cutoff = RANGE_HOURS[dateRange] ? Date.now() - RANGE_HOURS[dateRange] * 3_600_000 : 0;

  const filteredClusters = clusters.filter((c) => {
    if (isHierarchyFiltered && !sourceIds.has(c.sourceId)) return false;
    if (cutoff > 0 && new Date(c.createdAt).getTime() < cutoff) return false;
    switch (statusFilter) {
      case 'critical':
        return c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed';
      case 'pending_assign':
        return !c.assignedWorkerId && c.status !== 'verified_closed';
      case 'in_progress':
        return ['assigned', 'acknowledged', 'in_progress'].includes(c.status);
      case 'awaiting_review':
        return c.status === 'repaired';
      case 'closed':
        return c.status === 'verified_closed';
      default:
        return true;
    }
  });

  const filteredReports = reports.filter((r) => {
    if (isHierarchyFiltered && r.sourceId && !sourceIds.has(r.sourceId)) return false;
    if (cutoff > 0 && new Date(r.reportedAt).getTime() < cutoff) return false;
    return true;
  });

  return {
    statusFilter,
    setStatusFilter,
    sourceType,
    setSourceType,
    sourceStatus,
    setSourceStatus,
    dateRange,
    setDateRange,
    state,
    setState,
    district,
    setDistrict,
    panchayat,
    setPanchayat,
    availableStates,
    availableDistricts,
    availablePanchayats,
    filteredSources,
    filteredClusters,
    filteredReports,
  };
}

export type IncidentFilters = ReturnType<typeof useIncidentFilters>;
