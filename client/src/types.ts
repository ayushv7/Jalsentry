export type SourceType =
  | 'handpump'
  | 'public_tap'
  | 'borewell'
  | 'overhead_tank'
  | 'community_well'
  | 'school_tap';

export type SourceStatus =
  | 'safe'
  | 'under_inspection'
  | 'contaminated'
  | 'maintenance'
  | 'decommissioned';

export type VulnerableTag =
  | 'school'
  | 'anganwadi'
  | 'primary_health_center'
  | 'community_center'
  | 'residential_cluster'
  | 'none';

export interface WaterSource {
  id: string;
  name: string;
  type: SourceType;
  status: SourceStatus;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    gramPanchayat: string;
    ward: string;
    block: string;
    district: string;
    state: string;
  };
  vulnerableFacility: VulnerableTag;
  qrPayload: string;
  installedYear: number;
  depthMeters?: number;
  populationServed: number;
  lastTestedDate?: string;
  lastFTKResult?: {
    ph: number;
    turbidity: number;
    residualChlorine: number;
    coliform: 'Negative' | 'Positive';
    compliance: 'SAFE' | 'ALERT' | 'UNSAFE';
  };
  totalIncidentsCount: number;
  createdAt: string;
  updatedAt: string;
  recentClusters?: IncidentCluster[];
}

export type IssueCategory =
  | 'discoloration_turbid'
  | 'foul_odour'
  | 'chemical_taste'
  | 'pipe_leakage_sewage'
  | 'health_symptoms'
  | 'pump_breakdown';

export type ReportStatus =
  | 'submitted'
  | 'identified'
  | 'clustered'
  | 'prioritized'
  | 'assigned'
  | 'investigating'
  | 'repaired'
  | 'verified_closed';

export interface CitizenReport {
  id: string;
  sourceId?: string;
  reporterName: string;
  reporterPhone?: string;
  issues: IssueCategory[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  photoUrl?: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
    accuracyMeters?: number;
  };
  matchedDistanceMeters?: number;
  status: ReportStatus;
  clusterId?: string;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  reportedAt: string;
  syncSource: 'online' | 'offline_sync';
}

export interface FTKTestData {
  ph: number;
  turbidity: number;
  tds: number;
  residualChlorine: number;
  coliformH2S: 'Negative' | 'Positive';
  nitrate: number;
  fluoride: number;
  iron?: number;
  arsenic?: number;
  overallVerdict: 'POTABLE_SAFE' | 'REQUIRES_TREATMENT' | 'BIOHAZARD_CONTAMINATED';
  violations: string[];
}

export interface IncidentResolution {
  verifiedByWorkerId: string;
  verifiedByWorkerName: string;
  initialFTK: FTKTestData;
  actionTaken: string;
  remedyType: 'shock_chlorination' | 'pipeline_repair' | 'pump_replacement' | 'valve_servicing' | 'source_isolation';
  repairProofPhotoUrl?: string;
  postRepairFTK?: FTKTestData;
  notes: string;
  completedAt: string;
}

export interface IncidentCluster {
  id: string;
  sourceId: string;
  sourceName: string;
  center: {
    latitude: number;
    longitude: number;
  };
  reportsCount: number;
  reportIds: string[];
  issuesSummary: IssueCategory[];
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  vulnerablePopulationTag: VulnerableTag;
  status: 'active' | 'assigned' | 'in_progress' | 'repaired' | 'verified_closed';
  slaHours: number;
  createdAt: string;
  slaDeadline: string;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  resolution?: IncidentResolution;
  closedAt?: string;
  auditTrail: {
    step: number;
    title: string;
    detail: string;
    timestamp: string;
    actor: string;
  }[];
}

export interface FieldWorker {
  id: string;
  name: string;
  role: string;
  phone: string;
  panchayat: string;
  activeTasksCount: number;
  resolvedTasksCount: number;
}

export interface AnalyticsData {
  totalSources: number;
  safeSources: number;
  sourceComplianceRatePct: number;
  totalReports: number;
  totalClusters: number;
  activeClusters: number;
  criticalClusters: number;
  resolvedClusters: number;
  resolutionRatePct: number;
  slaBreachedCount: number;
  slaWarningCount: number;
  activeWorkersCount: number;
}

