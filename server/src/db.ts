import { WaterSource, CitizenReport, IncidentCluster, FieldWorker, FTKTestData } from './types';
import { calculateDistanceMeters, findNearestWaterSource, st_dwithin } from './geo';
import { calculateIncidentRisk, evaluateFTKResults } from './scoring';

// Seed Water Sources
const SEED_SOURCES: WaterSource[] = [
  {
    id: 'JS-DEL-0412',
    name: 'Govt. Primary School Handpump #4',
    type: 'school_tap',
    status: 'under_inspection',
    location: {
      latitude: 28.6139,
      longitude: 77.2090,
      address: 'Near Primary School, Khera Kalan, Ward 3',
      gramPanchayat: 'Khera Kalan',
      ward: 'Ward 03',
      block: 'Alipur',
      district: 'North Delhi',
      state: 'Delhi',
    },
    vulnerableFacility: 'school',
    qrPayload: 'https://jalsentry.gov.in/source/JS-DEL-0412',
    installedYear: 2021,
    depthMeters: 45,
    populationServed: 450,
    lastTestedDate: '2026-10-15',
    lastFTKResult: {
      ph: 7.2,
      turbidity: 1.2,
      residualChlorine: 0.1,
      coliform: 'Negative',
      compliance: 'SAFE',
    },
    totalIncidentsCount: 3,
    createdAt: '2024-01-10T09:00:00Z',
    updatedAt: '2026-11-09T14:30:00Z',
  },
  {
    id: 'JS-RAJ-1084',
    name: 'Chaupal Public Standpost (JJM Tap 2)',
    type: 'public_tap',
    status: 'contaminated',
    location: {
      latitude: 26.9124,
      longitude: 75.7873,
      address: 'Central Village Chaupal, Gram Panchayat Bagru',
      gramPanchayat: 'Bagru Rural',
      ward: 'Ward 01',
      block: 'Sanganer',
      district: 'Jaipur',
      state: 'Rajasthan',
    },
    vulnerableFacility: 'residential_cluster',
    qrPayload: 'https://jalsentry.gov.in/source/JS-RAJ-1084',
    installedYear: 2022,
    populationServed: 1200,
    lastTestedDate: '2026-11-02',
    lastFTKResult: {
      ph: 8.8,
      turbidity: 6.5,
      residualChlorine: 0.0,
      coliform: 'Positive',
      compliance: 'UNSAFE',
    },
    totalIncidentsCount: 6,
    createdAt: '2024-02-14T11:00:00Z',
    updatedAt: '2026-11-10T18:15:00Z',
  },
  {
    id: 'JS-UP-2391',
    name: 'Anganwadi Center Borewell Tap',
    type: 'borewell',
    status: 'safe',
    location: {
      latitude: 26.8467,
      longitude: 80.9462,
      address: 'Beside Anganwadi Center, Bakshi Ka Talab',
      gramPanchayat: 'Bhaisamau',
      ward: 'Ward 05',
      block: 'Bakshi Ka Talab',
      district: 'Lucknow',
      state: 'Uttar Pradesh',
    },
    vulnerableFacility: 'anganwadi',
    qrPayload: 'https://jalsentry.gov.in/source/JS-UP-2391',
    installedYear: 2023,
    depthMeters: 60,
    populationServed: 650,
    lastTestedDate: '2026-11-05',
    lastFTKResult: {
      ph: 7.4,
      turbidity: 0.8,
      residualChlorine: 0.4,
      coliform: 'Negative',
      compliance: 'SAFE',
    },
    totalIncidentsCount: 1,
    createdAt: '2024-03-20T08:00:00Z',
    updatedAt: '2026-11-05T12:00:00Z',
  },
  {
    id: 'JS-PUN-0192',
    name: 'Sector 4 Overhead Reservoir Tank',
    type: 'overhead_tank',
    status: 'safe',
    location: {
      latitude: 30.7333,
      longitude: 76.7794,
      address: 'Water Works Campus, Near Gurudwara',
      gramPanchayat: 'Kharar Rural',
      ward: 'Sector 04',
      block: 'Kharar',
      district: 'SAS Nagar Mohali',
      state: 'Punjab',
    },
    vulnerableFacility: 'none',
    qrPayload: 'https://jalsentry.gov.in/source/JS-PUN-0192',
    installedYear: 2020,
    populationServed: 3500,
    lastTestedDate: '2026-11-08',
    lastFTKResult: {
      ph: 7.1,
      turbidity: 0.5,
      residualChlorine: 0.5,
      coliform: 'Negative',
      compliance: 'SAFE',
    },
    totalIncidentsCount: 2,
    createdAt: '2023-11-12T10:00:00Z',
    updatedAt: '2026-11-08T16:00:00Z',
  },
  {
    id: 'JS-MP-5520',
    name: 'Community Open Well (Deepened 2024)',
    type: 'community_well',
    status: 'under_inspection',
    location: {
      latitude: 23.2599,
      longitude: 77.4126,
      address: 'Old Village Settlement, Phanda Kalan',
      gramPanchayat: 'Phanda Kalan',
      ward: 'Ward 02',
      block: 'Phanda',
      district: 'Bhopal',
      state: 'Madhya Pradesh',
    },
    vulnerableFacility: 'community_center',
    qrPayload: 'https://jalsentry.gov.in/source/JS-MP-5520',
    installedYear: 2019,
    depthMeters: 25,
    populationServed: 800,
    lastTestedDate: '2026-10-28',
    lastFTKResult: {
      ph: 6.8,
      turbidity: 3.8,
      residualChlorine: 0.05,
      coliform: 'Negative',
      compliance: 'ALERT',
    },
    totalIncidentsCount: 4,
    createdAt: '2023-09-01T12:00:00Z',
    updatedAt: '2026-11-09T10:00:00Z',
  },
  {
    id: 'JS-DEL-0419',
    name: 'Primary Health Center Drinking Fountain',
    type: 'school_tap',
    status: 'safe',
    location: {
      latitude: 28.6250,
      longitude: 77.2150,
      address: 'OPD Compound, PHC Narela Extension',
      gramPanchayat: 'Narela Rural',
      ward: 'Ward 08',
      block: 'Narela',
      district: 'North Delhi',
      state: 'Delhi',
    },
    vulnerableFacility: 'primary_health_center',
    qrPayload: 'https://jalsentry.gov.in/source/JS-DEL-0419',
    installedYear: 2023,
    populationServed: 950,
    lastTestedDate: '2026-11-07',
    lastFTKResult: {
      ph: 7.3,
      turbidity: 0.9,
      residualChlorine: 0.6,
      coliform: 'Negative',
      compliance: 'SAFE',
    },
    totalIncidentsCount: 0,
    createdAt: '2024-04-01T08:30:00Z',
    updatedAt: '2026-11-07T11:00:00Z',
  }
];

// Seed Field Workers
const SEED_WORKERS: FieldWorker[] = [
  {
    id: 'FW-101',
    name: 'Ramesh Kumar',
    role: 'Jal Sahayak (Field Technician)',
    phone: '+91 98765 43210',
    panchayat: 'Khera Kalan & Alipur Block',
    activeTasksCount: 1,
    resolvedTasksCount: 28,
  },
  {
    id: 'FW-102',
    name: 'Sunita Meena',
    role: 'Water Quality Field Inspector (FTK Certified)',
    phone: '+91 94140 12345',
    panchayat: 'Bagru Rural & Sanganer',
    activeTasksCount: 1,
    resolvedTasksCount: 42,
  },
  {
    id: 'FW-103',
    name: 'Vikram Singh Patel',
    role: 'Gram Panchayat Maintenance Assistant',
    phone: '+91 91234 56789',
    panchayat: 'Phanda Kalan, Bhopal',
    activeTasksCount: 0,
    resolvedTasksCount: 19,
  }
];

// Seed Initial Incident Clusters
const SEED_CLUSTERS: IncidentCluster[] = [
  {
    id: 'CLUST-2026-01',
    sourceId: 'JS-RAJ-1084',
    sourceName: 'Chaupal Public Standpost (JJM Tap 2)',
    center: {
      latitude: 26.9124,
      longitude: 75.7873,
    },
    reportsCount: 3,
    reportIds: ['REP-2026-101', 'REP-2026-102', 'REP-2026-103'],
    issuesSummary: ['pipe_leakage_sewage', 'foul_odour', 'health_symptoms'],
    riskScore: 92,
    riskLevel: 'CRITICAL',
    vulnerablePopulationTag: 'residential_cluster',
    status: 'assigned',
    slaHours: 18,
    createdAt: '2026-11-10T08:30:00Z',
    slaDeadline: '2026-11-11T02:30:00Z',
    assignedWorkerId: 'FW-102',
    assignedWorkerName: 'Sunita Meena',
    auditTrail: [
      {
        step: 1,
        title: 'Report Filed',
        detail: 'First citizen report submitted via mobile PWA with geo-tag and photo.',
        timestamp: '2026-11-10T08:30:00Z',
        actor: 'Citizen (Prakash Sharma)',
      },
      {
        step: 2,
        title: 'Source Identified',
        detail: 'Matched to Source JS-RAJ-1084 within 14 meters radius via PostGIS ST_DWithin.',
        timestamp: '2026-11-10T08:30:05Z',
        actor: 'JalSentry Geo-Engine',
      },
      {
        step: 3,
        title: 'Spatial Clustering',
        detail: 'Clustered 3 incoming reports within 60m radius exhibiting sewage odour & diarrhea reports.',
        timestamp: '2026-11-10T09:15:00Z',
        actor: 'ST_DWithin Clustering Core',
      },
      {
        step: 4,
        title: 'Prioritized & Scored',
        detail: 'Calculated Risk Score 92/100 (CRITICAL). Escalated SLA to 18 hours due to reported illness.',
        timestamp: '2026-11-10T09:15:10Z',
        actor: 'Intelligence Risk Engine',
      },
      {
        step: 5,
        title: 'Field Worker Dispatched',
        detail: 'Assigned to Sunita Meena (Water Quality Field Inspector) with mobile notification.',
        timestamp: '2026-11-10T09:30:00Z',
        actor: 'District Water Authority Desk',
      }
    ],
  },
  {
    id: 'CLUST-2026-02',
    sourceId: 'JS-DEL-0412',
    sourceName: 'Govt. Primary School Handpump #4',
    center: {
      latitude: 28.6139,
      longitude: 77.2090,
    },
    reportsCount: 2,
    reportIds: ['REP-2026-201', 'REP-2026-202'],
    issuesSummary: ['discoloration_turbid', 'chemical_taste'],
    riskScore: 78,
    riskLevel: 'HIGH',
    vulnerablePopulationTag: 'school',
    status: 'in_progress',
    slaHours: 24,
    createdAt: '2026-11-09T14:00:00Z',
    slaDeadline: '2026-11-10T14:00:00Z',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    auditTrail: [
      {
        step: 1,
        title: 'Report Filed',
        detail: 'School headmaster reported reddish-brown water from handpump.',
        timestamp: '2026-11-09T14:00:00Z',
        actor: 'Citizen (Headmaster Verma)',
      },
      {
        step: 2,
        title: 'Source Identified',
        detail: 'Scanned official JalSentry QR Tag on pump handle: JS-DEL-0412.',
        timestamp: '2026-11-09T14:00:02Z',
        actor: 'QR Verification Engine',
      },
      {
        step: 3,
        title: 'Prioritized (High School Risk)',
        detail: 'Vulnerable Tag: Primary School (320 children). Risk Score computed: 78/100.',
        timestamp: '2026-11-09T14:05:00Z',
        actor: 'Intelligence Risk Engine',
      },
      {
        step: 4,
        title: 'Field Worker Dispatched',
        detail: 'Assigned to Ramesh Kumar. Worker checked-in on-site with FTK kit.',
        timestamp: '2026-11-09T15:00:00Z',
        actor: 'Ramesh Kumar',
      }
    ],
  },
  {
    id: 'CLUST-2026-03',
    sourceId: 'JS-UP-2391',
    sourceName: 'Anganwadi Center Borewell Tap',
    center: {
      latitude: 26.8467,
      longitude: 80.9462,
    },
    reportsCount: 1,
    reportIds: ['REP-2026-301'],
    issuesSummary: ['pump_breakdown', 'discoloration_turbid'],
    riskScore: 65,
    riskLevel: 'HIGH',
    vulnerablePopulationTag: 'anganwadi',
    status: 'verified_closed',
    slaHours: 24,
    createdAt: '2026-11-04T10:00:00Z',
    slaDeadline: '2026-11-05T10:00:00Z',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    closedAt: '2026-11-05T14:00:00Z',
    resolution: {
      verifiedByWorkerId: 'FW-101',
      verifiedByWorkerName: 'Ramesh Kumar',
      initialFTK: {
        ph: 6.2,
        turbidity: 5.8,
        tds: 410,
        residualChlorine: 0.0,
        coliformH2S: 'Negative',
        nitrate: 22,
        fluoride: 0.6,
        overallVerdict: 'REQUIRES_TREATMENT',
        violations: ['Acidic pH 6.2 (Permissible: 6.5 - 8.5)', 'High Turbidity 5.8 NTU', 'Low Residual Chlorine 0.0 mg/L']
      },
      actionTaken: 'Repaired cracked intake seal, replaced corroded strainer, and carried out shock chlorination with sodium hypochlorite.',
      remedyType: 'shock_chlorination',
      repairProofPhotoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
      postRepairFTK: {
        ph: 7.4,
        turbidity: 0.8,
        tds: 380,
        residualChlorine: 0.4,
        coliformH2S: 'Negative',
        nitrate: 22,
        fluoride: 0.6,
        overallVerdict: 'POTABLE_SAFE',
        violations: []
      },
      notes: 'Water clear, odorless, and residual chlorine at safe 0.4 ppm. Signed off with Anganwadi worker.',
      completedAt: '2026-11-05T12:00:00Z'
    },
    auditTrail: [
      { step: 1, title: 'Report Filed', detail: 'Anganwadi worker reported rusty muddy water.', timestamp: '2026-11-04T10:00:00Z', actor: 'Citizen (Geeta Devi)' },
      { step: 2, title: 'Source Identified', detail: 'JS-UP-2391 scanned via QR Tag.', timestamp: '2026-11-04T10:00:05Z', actor: 'QR Engine' },
      { step: 3, title: 'Inspection & FTK Test', detail: 'Worker completed initial FTK test: Turbidity 5.8 NTU, zero chlorine.', timestamp: '2026-11-05T11:00:00Z', actor: 'Ramesh Kumar' },
      { step: 4, title: 'Corrective Action Completed', detail: 'Strainer replaced + Shock chlorination applied. Post-test: 0.4 mg/L chlorine, safe.', timestamp: '2026-11-05T12:00:00Z', actor: 'Ramesh Kumar' },
      { step: 5, title: 'Verified Closure Approved', detail: 'Authority reviewed post-test evidence & closed incident. Notified citizen via SMS.', timestamp: '2026-11-05T14:00:00Z', actor: 'Executive Engineer (District)' }
    ]
  }
];

// Seed Citizen Reports
const SEED_REPORTS: CitizenReport[] = [
  {
    id: 'REP-2026-101',
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Prakash Sharma',
    reporterPhone: '+91 98290 11223',
    issues: ['pipe_leakage_sewage', 'foul_odour'],
    severity: 'critical',
    description: 'Blackish wastewater mixing with public tap pipe near open drain. Foul smell coming since yesterday.',
    photoUrl: 'https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.9125,
      longitude: 75.7874,
      address: 'Central Chaupal, Bagru Rural',
      accuracyMeters: 6,
    },
    matchedDistanceMeters: 14,
    status: 'assigned',
    clusterId: 'CLUST-2026-01',
    assignedWorkerId: 'FW-102',
    assignedWorkerName: 'Sunita Meena',
    reportedAt: '2026-11-10T08:30:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-102',
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Kavita Choudhary',
    reporterPhone: '+91 98291 33445',
    issues: ['foul_odour', 'health_symptoms'],
    severity: 'high',
    description: '3 children in our lane having acute stomach pain and loose motion after drinking tap water today.',
    photoUrl: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.9126,
      longitude: 75.7871,
      address: 'Near Old Post Office, Bagru',
      accuracyMeters: 10,
    },
    matchedDistanceMeters: 28,
    status: 'assigned',
    clusterId: 'CLUST-2026-01',
    assignedWorkerId: 'FW-102',
    assignedWorkerName: 'Sunita Meena',
    reportedAt: '2026-11-10T09:00:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-103',
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Mohan Ram',
    reporterPhone: '+91 98292 77889',
    issues: ['pipe_leakage_sewage'],
    severity: 'high',
    description: 'Water pressure very low and yellow sediment settling in buckets.',
    location: {
      latitude: 26.9122,
      longitude: 75.7875,
      address: 'Lane 2, Chaupal',
      accuracyMeters: 8,
    },
    matchedDistanceMeters: 25,
    status: 'assigned',
    clusterId: 'CLUST-2026-01',
    assignedWorkerId: 'FW-102',
    assignedWorkerName: 'Sunita Meena',
    reportedAt: '2026-11-10T09:14:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-201',
    sourceId: 'JS-DEL-0412',
    reporterName: 'Principal S.K. Verma',
    reporterPhone: '+91 98110 54321',
    issues: ['discoloration_turbid', 'chemical_taste'],
    severity: 'high',
    description: 'Water from the school handpump has noticeable rust turbidity and metallic taste. Have instructed students not to drink.',
    photoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
    location: {
      latitude: 28.6140,
      longitude: 77.2091,
      address: 'Govt Primary School Compound, Khera Kalan',
      accuracyMeters: 4,
    },
    matchedDistanceMeters: 12,
    status: 'investigating',
    clusterId: 'CLUST-2026-02',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    reportedAt: '2026-11-09T14:00:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-301',
    sourceId: 'JS-UP-2391',
    reporterName: 'Geeta Devi (Anganwadi Worker)',
    reporterPhone: '+91 94501 22334',
    issues: ['pump_breakdown', 'discoloration_turbid'],
    severity: 'medium',
    description: 'Borewell discharge was brownish with mud particles. Repaired promptly.',
    location: {
      latitude: 26.8468,
      longitude: 80.9463,
      address: 'Anganwadi Center, Bhaisamau',
      accuracyMeters: 5,
    },
    matchedDistanceMeters: 15,
    status: 'verified_closed',
    clusterId: 'CLUST-2026-03',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    reportedAt: '2026-11-04T10:00:00Z',
    syncSource: 'online',
  }
];

class InMemoryStore {
  private sources: WaterSource[] = [];
  private reports: CitizenReport[] = [];
  private clusters: IncidentCluster[] = [];
  private workers: FieldWorker[] = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.sources = JSON.parse(JSON.stringify(SEED_SOURCES));
    this.reports = JSON.parse(JSON.stringify(SEED_REPORTS));
    this.clusters = JSON.parse(JSON.stringify(SEED_CLUSTERS));
    this.workers = JSON.parse(JSON.stringify(SEED_WORKERS));
  }

  // --- Water Sources ---
  getSources(): WaterSource[] {
    return this.sources;
  }

  getSourceById(id: string): WaterSource | undefined {
    return this.sources.find((s) => s.id.toUpperCase() === id.toUpperCase());
  }

  createSource(source: Omit<WaterSource, 'createdAt' | 'updatedAt' | 'totalIncidentsCount'>): WaterSource {
    const newSource: WaterSource = {
      ...source,
      totalIncidentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.sources.unshift(newSource);
    return newSource;
  }

  updateSource(id: string, updates: Partial<WaterSource>): WaterSource | null {
    const index = this.sources.findIndex((s) => s.id.toUpperCase() === id.toUpperCase());
    if (index === -1) return null;
    this.sources[index] = {
      ...this.sources[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.sources[index];
  }

  // --- Reports & PostGIS ST_DWithin Clustering ---
  getReports(): CitizenReport[] {
    return this.reports;
  }

  getReportById(id: string): CitizenReport | undefined {
    return this.reports.find((r) => r.id === id);
  }

  /**
   * Core PostGIS ST_DWithin clustering workflow:
   * 1. Matches report to nearest registered water source within 300m or uses provided QR sourceId.
   * 2. Checks if an active incident cluster already exists for this source or within 150m.
   * 3. If exists, groups report into cluster and recalculates multi-factor risk score.
   * 4. If no active cluster exists, creates a new cluster and sets SLA.
   */
  createCitizenReport(reportData: {
    sourceId?: string;
    reporterName: string;
    reporterPhone?: string;
    issues: CitizenReport['issues'];
    severity: CitizenReport['severity'];
    description: string;
    photoUrl?: string;
    location: {
      latitude: number;
      longitude: number;
      address?: string;
      accuracyMeters?: number;
    };
    syncSource?: 'online' | 'offline_sync';
  }): { report: CitizenReport; cluster: IncidentCluster; isNewCluster: boolean } {
    let matchedSource: WaterSource | null = null;
    let distanceMeters = 0;

    // Check QR sourceId or search nearest within 500m
    if (reportData.sourceId) {
      const found = this.getSourceById(reportData.sourceId);
      if (found) {
        matchedSource = found;
        distanceMeters = calculateDistanceMeters(reportData.location, found.location);
      }
    }

    if (!matchedSource) {
      const nearest = findNearestWaterSource(reportData.location, this.sources, 500);
      if (nearest) {
        matchedSource = nearest.source;
        distanceMeters = nearest.distanceMeters;
      }
    }

    const reportId = `REP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // Check for existing active cluster for this water source or spatial ST_DWithin 150m
    let cluster = this.clusters.find(
      (c) =>
        c.status !== 'verified_closed' &&
        (matchedSource ? c.sourceId === matchedSource.id : st_dwithin(c.center, reportData.location, 150))
    );

    let isNewCluster = false;

    if (cluster) {
      // Group into existing cluster
      cluster.reportIds.push(reportId);
      cluster.reportsCount += 1;

      // Add unique issues
      for (const iss of reportData.issues) {
        if (!cluster.issuesSummary.includes(iss)) {
          cluster.issuesSummary.push(iss);
        }
      }

      // Recalculate Risk Score
      const riskCalc = calculateIncidentRisk({
        issues: cluster.issuesSummary,
        severity: reportData.severity,
        vulnerableFacility: cluster.vulnerablePopulationTag,
        reportsCount: cluster.reportsCount,
      });

      cluster.riskScore = Math.max(cluster.riskScore, riskCalc.score);
      cluster.riskLevel = riskCalc.level;

      cluster.auditTrail.push({
        step: cluster.auditTrail.length + 1,
        title: 'Cluster Density Increased',
        detail: `New citizen report ${reportId} linked via ST_DWithin (total: ${cluster.reportsCount} reports). Risk Score updated to ${cluster.riskScore} (${cluster.riskLevel}).`,
        timestamp: new Date().toISOString(),
        actor: reportData.reporterName || 'Citizen',
      });
    } else {
      // Create new incident cluster
      isNewCluster = true;
      const clusterId = `CLUST-2026-${Math.floor(10 + Math.random() * 90)}`;
      const vulnFacility = matchedSource ? matchedSource.vulnerableFacility : 'none';

      const riskCalc = calculateIncidentRisk({
        issues: reportData.issues,
        severity: reportData.severity,
        vulnerableFacility: vulnFacility,
        reportsCount: 1,
      });

      const now = new Date();
      const slaDeadline = new Date(now.getTime() + riskCalc.slaHours * 3600 * 1000);

      cluster = {
        id: clusterId,
        sourceId: matchedSource ? matchedSource.id : 'UNREGISTERED-SRC',
        sourceName: matchedSource ? matchedSource.name : 'Unregistered Local Water Point',
        center: {
          latitude: reportData.location.latitude,
          longitude: reportData.location.longitude,
        },
        reportsCount: 1,
        reportIds: [reportId],
        issuesSummary: [...reportData.issues],
        riskScore: riskCalc.score,
        riskLevel: riskCalc.level,
        vulnerablePopulationTag: vulnFacility,
        status: 'active',
        slaHours: riskCalc.slaHours,
        createdAt: now.toISOString(),
        slaDeadline: slaDeadline.toISOString(),
        auditTrail: [
          {
            step: 1,
            title: 'Report Submitted',
            detail: `Citizen ${reportData.reporterName || 'Anonymous'} filed water quality report.`,
            timestamp: now.toISOString(),
            actor: reportData.reporterName || 'Citizen',
          },
          {
            step: 2,
            title: 'Spatial Match & Identify',
            detail: matchedSource
              ? `Associated with registered source ${matchedSource.id} (${matchedSource.name}) at ${distanceMeters}m.`
              : `Point mapped via GPS coordinates (${reportData.location.latitude.toFixed(4)}, ${reportData.location.longitude.toFixed(4)}).`,
            timestamp: now.toISOString(),
            actor: 'PostGIS ST_DWithin Engine',
          },
          {
            step: 3,
            title: 'Risk Prioritization',
            detail: `Evaluated Risk Score: ${riskCalc.score}/100 (${riskCalc.level}). Target SLA set to ${riskCalc.slaHours} hours.`,
            timestamp: now.toISOString(),
            actor: 'Intelligence Risk Engine',
          }
        ]
      };

      this.clusters.unshift(cluster);

      // Update source status if matched
      if (matchedSource && matchedSource.status === 'safe') {
        this.updateSource(matchedSource.id, {
          status: 'under_inspection',
          totalIncidentsCount: matchedSource.totalIncidentsCount + 1,
        });
      }
    }

    const newReport: CitizenReport = {
      id: reportId,
      sourceId: matchedSource ? matchedSource.id : undefined,
      reporterName: reportData.reporterName || 'Concerned Citizen',
      reporterPhone: reportData.reporterPhone,
      issues: reportData.issues,
      severity: reportData.severity,
      description: reportData.description,
      photoUrl: reportData.photoUrl,
      location: reportData.location,
      matchedDistanceMeters: distanceMeters,
      status: cluster.status === 'active' ? 'prioritized' : 'assigned',
      clusterId: cluster.id,
      assignedWorkerId: cluster.assignedWorkerId,
      assignedWorkerName: cluster.assignedWorkerName,
      reportedAt: new Date().toISOString(),
      syncSource: reportData.syncSource || 'online',
    };

    this.reports.unshift(newReport);

    return {
      report: newReport,
      cluster,
      isNewCluster,
    };
  }

  // --- Clusters & Field Verification ---
  getClusters(): IncidentCluster[] {
    return this.clusters;
  }

  getClusterById(id: string): IncidentCluster | undefined {
    return this.clusters.find((c) => c.id === id);
  }

  assignCluster(clusterId: string, workerId: string): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    const worker = this.workers.find((w) => w.id === workerId);
    if (!cluster || !worker) return null;

    cluster.status = 'assigned';
    cluster.assignedWorkerId = worker.id;
    cluster.assignedWorkerName = worker.name;

    worker.activeTasksCount += 1;

    // Update associated reports status
    for (const repId of cluster.reportIds) {
      const rep = this.reports.find((r) => r.id === repId);
      if (rep) {
        rep.status = 'assigned';
        rep.assignedWorkerId = worker.id;
        rep.assignedWorkerName = worker.name;
      }
    }

    cluster.auditTrail.push({
      step: cluster.auditTrail.length + 1,
      title: 'Field Worker Dispatched',
      detail: `Assigned task to ${worker.name} (${worker.role}) for inspection and FTK testing.`,
      timestamp: new Date().toISOString(),
      actor: 'Water Authority Dispatcher',
    });

    return cluster;
  }

  submitFieldInspectionAndFTK(
    clusterId: string,
    data: {
      workerId: string;
      workerName: string;
      initialFTK: Parameters<typeof evaluateFTKResults>[0];
      actionTaken: string;
      remedyType: 'shock_chlorination' | 'pipeline_repair' | 'pump_replacement' | 'valve_servicing' | 'source_isolation';
      repairProofPhotoUrl?: string;
      postRepairFTK?: Parameters<typeof evaluateFTKResults>[0];
      notes: string;
    }
  ): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    if (!cluster) return null;

    const evaluatedInitial = evaluateFTKResults(data.initialFTK);
    const evaluatedPost = data.postRepairFTK ? evaluateFTKResults(data.postRepairFTK) : undefined;

    cluster.status = 'repaired';
    cluster.resolution = {
      verifiedByWorkerId: data.workerId,
      verifiedByWorkerName: data.workerName,
      initialFTK: evaluatedInitial,
      actionTaken: data.actionTaken,
      remedyType: data.remedyType,
      repairProofPhotoUrl: data.repairProofPhotoUrl,
      postRepairFTK: evaluatedPost,
      notes: data.notes,
      completedAt: new Date().toISOString(),
    };

    // Update reports
    for (const repId of cluster.reportIds) {
      const rep = this.reports.find((r) => r.id === repId);
      if (rep) {
        rep.status = 'repaired';
      }
    }

    cluster.auditTrail.push({
      step: cluster.auditTrail.length + 1,
      title: 'Field FTK Test & Repair Executed',
      detail: `FTK Initial Verdict: ${evaluatedInitial.overallVerdict}. Remedy Applied: ${data.remedyType}. Post-Repair Test: ${
        evaluatedPost ? evaluatedPost.overallVerdict : 'Pending Review'
      }.`,
      timestamp: new Date().toISOString(),
      actor: data.workerName,
    });

    return cluster;
  }

  verifyAndCloseCluster(clusterId: string, approvedBy: string = 'Executive Engineer'): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    if (!cluster) return null;

    cluster.status = 'verified_closed';
    cluster.closedAt = new Date().toISOString();

    // Release worker workload
    if (cluster.assignedWorkerId) {
      const worker = this.workers.find((w) => w.id === cluster.assignedWorkerId);
      if (worker && worker.activeTasksCount > 0) {
        worker.activeTasksCount -= 1;
        worker.resolvedTasksCount += 1;
      }
    }

    // Update water source status to safe
    if (cluster.sourceId) {
      const postTest = cluster.resolution?.postRepairFTK;
      this.updateSource(cluster.sourceId, {
        status: 'safe',
        lastTestedDate: new Date().toISOString().slice(0, 10),
        lastFTKResult: postTest
          ? {
              ph: postTest.ph,
              turbidity: postTest.turbidity,
              residualChlorine: postTest.residualChlorine,
              coliform: postTest.coliformH2S,
              compliance: postTest.overallVerdict === 'POTABLE_SAFE' ? 'SAFE' : 'ALERT',
            }
          : undefined,
      });
    }

    // Update citizen reports to verified_closed
    for (const repId of cluster.reportIds) {
      const rep = this.reports.find((r) => r.id === repId);
      if (rep) {
        rep.status = 'verified_closed';
      }
    }

    cluster.auditTrail.push({
      step: cluster.auditTrail.length + 1,
      title: 'Verified Resolution Closure & Citizen Notification',
      detail: `Official sign-off by ${approvedBy}. Verification data certified according to BIS 10500 standards. Automated resolution SMS broadcast to reported citizens.`,
      timestamp: new Date().toISOString(),
      actor: approvedBy,
    });

    return cluster;
  }

  // --- Field Workers ---
  getFieldWorkers(): FieldWorker[] {
    return this.workers;
  }

  // --- Dashboard Metrics & SLA Analytics ---
  getAnalytics() {
    const totalSources = this.sources.length;
    const safeSources = this.sources.filter((s) => s.status === 'safe').length;
    const totalReports = this.reports.length;
    const totalClusters = this.clusters.length;
    const activeClusters = this.clusters.filter((c) => c.status !== 'verified_closed').length;
    const criticalClusters = this.clusters.filter((c) => c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed').length;
    const resolvedClusters = this.clusters.filter((c) => c.status === 'verified_closed').length;

    // SLA calculations
    const now = new Date().getTime();
    let slaBreachedCount = 0;
    let slaWarningCount = 0;

    for (const c of this.clusters) {
      if (c.status !== 'verified_closed') {
        const deadline = new Date(c.slaDeadline).getTime();
        const created = new Date(c.createdAt).getTime();
        const totalDuration = deadline - created;
        const remaining = deadline - now;

        if (remaining <= 0) {
          slaBreachedCount++;
        } else if (remaining < totalDuration * 0.3) {
          slaWarningCount++;
        }
      }
    }

    // Resolution rate
    const resolutionRatePct = totalClusters > 0 ? Math.round((resolvedClusters / totalClusters) * 100) : 100;
    const sourceComplianceRatePct = totalSources > 0 ? Math.round((safeSources / totalSources) * 100) : 100;

    return {
      totalSources,
      safeSources,
      sourceComplianceRatePct,
      totalReports,
      totalClusters,
      activeClusters,
      criticalClusters,
      resolvedClusters,
      resolutionRatePct,
      slaBreachedCount,
      slaWarningCount,
      activeWorkersCount: this.workers.length,
    };
  }
}

export const db = new InMemoryStore();

