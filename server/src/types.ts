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
  id: string; // e.g., "JS-DEL-0412"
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
  id: string; // e.g. "REP-2026-0812"
  sourceId?: string; // matched or scanned QR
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
  ph: number; // 6.5 - 8.5
  turbidity: number; // NTU (< 1 - 5)
  tds: number; // mg/L (< 500)
  residualChlorine: number; // mg/L (0.2 - 1.0)
  coliformH2S: 'Negative' | 'Positive';
  nitrate: number; // mg/L (< 45)
  fluoride: number; // mg/L (< 1.0 - 1.5)
  iron?: number; // mg/L (< 0.3)
  arsenic?: number; // mg/L (< 0.01)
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
  id: string; // e.g. "CLUST-2026-01"
  sourceId: string;
  sourceName: string;
  center: {
    latitude: number;
    longitude: number;
  };
  reportsCount: number;
  reportIds: string[];
  issuesSummary: IssueCategory[];
  riskScore: number; // 0 - 100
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

