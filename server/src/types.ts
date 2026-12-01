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
  responsibleAuthority?: {
    vwscSecretary: string;
    panchayatPaniSamiti: string;
    blockEngineer: string;
    districtMission: string;
    contactPhone?: string;
  };
  relatedReports?: CitizenReport[];
  recentClusters?: IncidentCluster[];
  inspectionHistory?: Array<{
    clusterId: string;
    date: string;
    inspectorName: string;
    status: string;
    riskScore: number;
    initialFTK?: any;
    remedyApplied?: string;
    resolutionDate?: string;
    verifiedCompliance?: string;
  }>;
  resolutionHistory?: Array<{
    clusterId: string;
    completedAt: string;
    verifiedByWorkerName: string;
    remedyType: string;
    actionTaken: string;
    initialFTK?: any;
    postRepairFTK?: any;
    notes?: string;
  }>;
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
  isPotentialDuplicate?: boolean;
  duplicateOfReportId?: string;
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

export type ClusterStatus =
  | 'active'
  | 'pending'
  | 'assigned'
  | 'acknowledged'
  | 'in_progress'
  | 'repaired'
  | 'verified_closed'
  | 'cancelled';

export interface IncidentTimestamps {
  detectionTime: string;
  clusteredTime: string;
  assignmentTime?: string;
  acknowledgementTime?: string;
  arrivalOrStartTime?: string;
  completionTime?: string;
  verifiedClosedTime?: string;
}

export interface ResponseMetrics {
  acknowledgementDelayMinutes?: number;
  responseDurationHours?: number;
  slaAdherence: boolean;
  slaRemainingHours: number;
}

export interface SeverityFactorBreakdown {
  populationAffectedScore: number;
  waterQualityRiskScore: number;
  clusterVelocityScore: number;
  vulnerableDemographicScore: number;
  evidenceConfidenceScore: number;
  dataStatus: 'confirmed' | 'estimated' | 'unverified';
  finalScore: number;
  explanation: string;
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
  status: ClusterStatus;
  slaHours: number;
  createdAt: string;
  slaDeadline: string;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  resolution?: IncidentResolution;
  closedAt?: string;
  timestamps?: IncidentTimestamps;
  metrics?: ResponseMetrics;
  severityFactors?: SeverityFactorBreakdown;
  auditTrail: {
    step: number;
    title: string;
    detail: string;
    timestamp: string;
    actor: string;
  }[];
}

export type WorkerSkill =
  | 'ftk_testing'
  | 'chlorination'
  | 'pipeline_repair'
  | 'pump_replacement'
  | 'electrical_pumps';

export type WorkerStatus = 'available' | 'busy' | 'off_duty';

export interface FieldWorker {
  id: string; // e.g. "FW-101"
  name: string;
  role: string;
  phone: string;
  panchayat: string;
  skills: WorkerSkill[];
  status: WorkerStatus;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  activeTasksCount: number;
  resolvedTasksCount: number;
  updatedAt?: string;
}

export type EquipmentType =
  | 'ftk_testing_kit'
  | 'chlorination_dosing_unit'
  | 'pipeline_welding_clamp'
  | 'submersible_dewatering_pump'
  | 'mobile_water_tanker';

export interface EquipmentResource {
  id: string; // e.g., "EQ-01"
  name: string;
  type: EquipmentType;
  status: 'available' | 'allocated' | 'maintenance';
  panchayat: string;
  location: {
    latitude: number;
    longitude: number;
    depotName: string;
  };
  allocatedToClusterId?: string;
  allocatedToWorkerId?: string;
  updatedAt: string;
}

export interface OperationalEscalation {
  id: string; // e.g., "ESC-01"
  clusterId: string;
  type:
    | 'unacknowledged_assignment'
    | 'approaching_deadline'
    | 'sla_overdue'
    | 'severity_spike'
    | 'ftk_verification_failed';
  severity: 'WARNING' | 'CRITICAL';
  message: string;
  triggerTime: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface WorkerRecommendation {
  workerId: string;
  workerName: string;
  matchScore: number;
  distanceKm: number;
  skillsMatched: WorkerSkill[];
  reasons: string[];
  workload: number;
  isAvailable: boolean;
}

export type UserRole = 'admin' | 'field_inspector' | 'field_worker' | 'citizen';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  phone?: string;
  panchayat?: string;
  workerId?: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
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
  escalationsCount: number;
  availableEquipment: number;
  allocatedEquipment: number;
  activeWorkersCount: number;
  availableWorkersCount: number;
}
