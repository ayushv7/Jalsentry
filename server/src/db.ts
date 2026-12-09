import fs from 'fs';
import path from 'path';
import {
  WaterSource,
  CitizenReport,
  IncidentCluster,
  FieldWorker,
  FTKTestData,
  EquipmentResource,
  OperationalEscalation,
  ClusterStatus,
} from './types';
import { calculateDistanceMeters, findNearestWaterSource, st_dwithin } from './geo';
import { evaluateFTKResults } from './scoring';
import {
  calculateDetailedIncidentSeverity,
  canTransitionCluster,
  checkClusterEscalations,
} from './intelligence';
import { shiftSeedTimes } from './format';
import { UserAccount, SEED_USERS } from './auth';

// Seed Water Sources
const SEED_SOURCES: WaterSource[] = [
  {
    id: 'JS-DEL-0412',
    name: 'Govt. Primary School Handpump #4',
    type: 'school_tap',
    status: 'under_inspection',
    location: {
      latitude: 28.6139,
      longitude: 77.209,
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
    createdAt: '2023-12-05T08:30:00Z',
    updatedAt: '2026-11-09T09:15:00Z',
  },
  {
    id: 'JS-RAJ-3319',
    name: 'Primary Health Center Tap Connection',
    type: 'school_tap',
    status: 'safe',
    location: {
      latitude: 26.9205,
      longitude: 75.792,
      address: 'Outpatient Ward, PHC Bagru Rural',
      gramPanchayat: 'Bagru Rural',
      ward: 'Ward 04',
      block: 'Sanganer',
      district: 'Jaipur',
      state: 'Rajasthan',
    },
    vulnerableFacility: 'primary_health_center',
    qrPayload: 'https://jalsentry.gov.in/source/JS-RAJ-3319',
    installedYear: 2024,
    populationServed: 1800,
    lastTestedDate: '2026-11-07',
    lastFTKResult: {
      ph: 7.3,
      turbidity: 0.6,
      residualChlorine: 0.45,
      coliform: 'Negative',
      compliance: 'SAFE',
    },
    totalIncidentsCount: 1,
    createdAt: '2024-04-01T10:00:00Z',
    updatedAt: '2026-11-07T11:45:00Z',
  },
];

// Seed Authoritative Field Personnel with explicit skills and coordinates
const SEED_WORKERS: FieldWorker[] = [
  {
    id: 'FW-101',
    name: 'Ramesh Kumar',
    role: 'Jal Sahayak (Field Technician)',
    phone: '+91 98765 43210',
    panchayat: 'Khera Kalan & Alipur Block',
    skills: ['pipeline_repair', 'pump_replacement', 'chlorination'],
    status: 'busy',
    location: {
      latitude: 28.6145,
      longitude: 77.2095,
      address: 'Near Alipur Water Booster Station, Delhi',
    },
    activeTasksCount: 1,
    resolvedTasksCount: 28,
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'FW-102',
    name: 'Sunita Meena',
    role: 'Water Quality Field Inspector (FTK Certified)',
    phone: '+91 94140 12345',
    panchayat: 'Bagru Rural & Sanganer',
    skills: ['ftk_testing', 'chlorination', 'pipeline_repair'],
    status: 'busy',
    location: {
      latitude: 26.912,
      longitude: 75.787,
      address: 'PHED Sub-Division Office, Bagru, Jaipur',
    },
    activeTasksCount: 1,
    resolvedTasksCount: 42,
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'FW-103',
    name: 'Vikram Singh Patel',
    role: 'Gram Panchayat Maintenance Assistant',
    phone: '+91 91234 56789',
    panchayat: 'Phanda Kalan, Bhopal',
    skills: ['electrical_pumps', 'pump_replacement', 'pipeline_repair'],
    status: 'available',
    location: {
      latitude: 23.259,
      longitude: 77.412,
      address: 'Panchayat Bhavan, Phanda Kalan, Bhopal',
    },
    activeTasksCount: 0,
    resolvedTasksCount: 19,
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'FW-104',
    name: 'Anjali Sharma',
    role: 'Junior Water Quality Chemist',
    phone: '+91 98220 54321',
    panchayat: 'Bagru Rural & Sanganer',
    skills: ['ftk_testing', 'chlorination'],
    status: 'available',
    location: {
      latitude: 26.915,
      longitude: 75.789,
      address: 'Community Health Center Lab, Bagru',
    },
    activeTasksCount: 0,
    resolvedTasksCount: 15,
    updatedAt: '2026-11-10T08:00:00Z',
  },
];

// Seed Field Equipment and Emergency Inventory
const SEED_EQUIPMENT: EquipmentResource[] = [
  {
    id: 'EQ-101',
    name: 'BIS 10500 Digital Colorimetric FTK Lab #1',
    type: 'ftk_testing_kit',
    status: 'allocated',
    panchayat: 'Bagru Rural',
    location: {
      latitude: 26.9124,
      longitude: 75.7873,
      depotName: 'Bagru Sub-Division Depot',
    },
    allocatedToClusterId: 'CLUST-2026-01',
    allocatedToWorkerId: 'FW-102',
    updatedAt: '2026-11-10T09:30:00Z',
  },
  {
    id: 'EQ-102',
    name: 'Mobile Shock Bleaching Dosing Unit (50 kg Cl)',
    type: 'chlorination_dosing_unit',
    status: 'available',
    panchayat: 'Bagru Rural',
    location: {
      latitude: 26.914,
      longitude: 75.785,
      depotName: 'Bagru Rural Central Depot',
    },
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'EQ-103',
    name: 'High-Pressure Pipe Joint Electrofusion Clamp',
    type: 'pipeline_welding_clamp',
    status: 'available',
    panchayat: 'Alipur Block',
    location: {
      latitude: 28.614,
      longitude: 77.208,
      depotName: 'North Delhi Emergency Depot',
    },
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'EQ-104',
    name: 'Submersible Sludge Dewatering Pump 5HP',
    type: 'submersible_dewatering_pump',
    status: 'available',
    panchayat: 'Phanda Kalan',
    location: {
      latitude: 23.258,
      longitude: 77.411,
      depotName: 'Bhopal Rural Depot',
    },
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'EQ-105',
    name: 'Emergency Potable Water Bowzer Tanker (6000L)',
    type: 'mobile_water_tanker',
    status: 'available',
    panchayat: 'Bagru Rural',
    location: {
      latitude: 26.916,
      longitude: 75.783,
      depotName: 'Jaipur District Water Depot',
    },
    updatedAt: '2026-11-10T08:00:00Z',
  },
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
    timestamps: {
      detectionTime: '2026-11-10T08:30:00Z',
      clusteredTime: '2026-11-10T09:15:00Z',
      assignmentTime: '2026-11-10T09:30:00Z',
    },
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
      },
    ],
  },
  {
    id: 'CLUST-2026-02',
    sourceId: 'JS-DEL-0412',
    sourceName: 'Govt. Primary School Handpump #4',
    center: {
      latitude: 28.6139,
      longitude: 77.209,
    },
    reportsCount: 2,
    reportIds: ['REP-2026-201', 'REP-2026-202'],
    issuesSummary: ['discoloration_turbid', 'chemical_taste'],
    riskScore: 68,
    riskLevel: 'HIGH',
    vulnerablePopulationTag: 'school',
    status: 'in_progress',
    slaHours: 24,
    createdAt: '2026-11-10T11:00:00Z',
    slaDeadline: '2026-11-11T11:00:00Z',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    timestamps: {
      detectionTime: '2026-11-10T11:00:00Z',
      clusteredTime: '2026-11-10T11:30:00Z',
      assignmentTime: '2026-11-10T11:45:00Z',
      acknowledgementTime: '2026-11-10T12:00:00Z',
      arrivalOrStartTime: '2026-11-10T12:30:00Z',
    },
    auditTrail: [
      {
        step: 1,
        title: 'School Complaint Lodged',
        detail: 'Headmaster noted muddy water with chemical taste after weekend pipeline maintenance.',
        timestamp: '2026-11-10T11:00:00Z',
        actor: 'Citizen (School Staff)',
      },
      {
        step: 2,
        title: 'Cluster Created',
        detail: 'Clustered 2 complaints within 35m radius.',
        timestamp: '2026-11-10T11:30:00Z',
        actor: 'Spatial Deduplication Engine',
      },
      {
        step: 3,
        title: 'Field Worker Dispatched',
        detail: 'Assigned to Ramesh Kumar. Worker acknowledged and checked-in on-site with FTK kit.',
        timestamp: '2026-11-10T11:45:00Z',
        actor: 'District Water Authority Desk',
      },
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
    issuesSummary: ['discoloration_turbid'],
    riskScore: 45,
    riskLevel: 'MEDIUM',
    vulnerablePopulationTag: 'anganwadi',
    status: 'verified_closed',
    slaHours: 48,
    createdAt: '2026-11-04T10:00:00Z',
    slaDeadline: '2026-11-06T10:00:00Z',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    resolution: {
      verifiedByWorkerId: 'FW-101',
      verifiedByWorkerName: 'Ramesh Kumar',
      initialFTK: {
        ph: 7.2,
        turbidity: 5.8,
        tds: 340,
        residualChlorine: 0.05,
        coliformH2S: 'Negative',
        nitrate: 22,
        fluoride: 0.7,
        overallVerdict: 'REQUIRES_TREATMENT',
        violations: ['Turbidity 5.8 NTU exceeds 5.0 NTU limit'],
      },
      actionTaken: 'Flushed sediment trap, serviced foot valve, and administered secondary chlorine tablet dosing.',
      remedyType: 'valve_servicing',
      repairProofPhotoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
      postRepairFTK: {
        ph: 7.4,
        turbidity: 0.8,
        tds: 310,
        residualChlorine: 0.4,
        coliformH2S: 'Negative',
        nitrate: 20,
        fluoride: 0.7,
        overallVerdict: 'POTABLE_SAFE',
        violations: [],
      },
      notes: 'Water clear, odorless, and residual chlorine at safe 0.4 ppm. Signed off with Anganwadi worker.',
      completedAt: '2026-11-05T13:45:00Z',
    },
    closedAt: '2026-11-05T14:00:00Z',
    auditTrail: [
      { step: 1, title: 'Report Filed', detail: 'Anganwadi worker reported rusty muddy water.', timestamp: '2026-11-04T10:00:00Z', actor: 'Citizen (Geeta Devi)' },
      { step: 2, title: 'Dispatched', detail: 'Dispatched to Ramesh Kumar.', timestamp: '2026-11-04T10:30:00Z', actor: 'Authority Desk' },
      { step: 3, title: 'Inspection & FTK Test', detail: 'Worker completed initial FTK test: Turbidity 5.8 NTU, zero chlorine.', timestamp: '2026-11-05T11:00:00Z', actor: 'Ramesh Kumar' },
      { step: 4, title: 'Remediation Executed', detail: 'Flushed sediment trap and shock dosed with chlorine.', timestamp: '2026-11-05T13:45:00Z', actor: 'Ramesh Kumar' },
      { step: 5, title: 'Verified Closure Approved', detail: 'Authority reviewed post-test evidence & closed incident. Notified citizen via SMS.', timestamp: '2026-11-05T14:00:00Z', actor: 'Executive Engineer (District)' },
    ],
  },
];

// Seed Initial Citizen Reports
const SEED_REPORTS: CitizenReport[] = [
  {
    id: 'REP-2026-101',
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Prakash Sharma',
    reporterPhone: '+91 99887 76655',
    issues: ['pipe_leakage_sewage', 'foul_odour'],
    severity: 'high',
    description: 'Sewer water overflowing into broken drinking water pipe near the chaupal banyan tree.',
    photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.9123,
      longitude: 75.7874,
      address: 'Near Old Chaupal Banyan Tree, Bagru',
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
    reporterName: 'Kavita Meena',
    reporterPhone: '+91 98223 34455',
    issues: ['foul_odour', 'health_symptoms'],
    severity: 'critical',
    description: 'Water has pungent rotten egg smell. Two children in our household developed severe stomach cramps and vomiting.',
    photoUrl: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.9125,
      longitude: 75.7872,
      address: 'House #42, Chaupal Galli, Bagru',
      accuracyMeters: 9,
    },
    matchedDistanceMeters: 18,
    status: 'assigned',
    clusterId: 'CLUST-2026-01',
    assignedWorkerId: 'FW-102',
    assignedWorkerName: 'Sunita Meena',
    reportedAt: '2026-11-10T09:05:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-103',
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Sohan Lal',
    reporterPhone: '+91 97112 23344',
    issues: ['pipe_leakage_sewage'],
    severity: 'high',
    description: 'Cracked PVC joint leaking continuously onto the road, mud entering during suction.',
    photoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.9122,
      longitude: 75.7871,
      address: 'Chaupal Main Standpost, Bagru',
      accuracyMeters: 12,
    },
    matchedDistanceMeters: 28,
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
    reporterName: 'Mukesh Tyagi (Headmaster)',
    reporterPhone: '+91 99110 01122',
    issues: ['discoloration_turbid', 'chemical_taste'],
    severity: 'high',
    description: 'School handpump water came out brownish red this morning. Metallic chemical aftertaste.',
    photoUrl: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop',
    location: {
      latitude: 28.614,
      longitude: 77.2091,
      address: 'Primary School Courtyard, Khera Kalan',
      accuracyMeters: 5,
    },
    matchedDistanceMeters: 15,
    status: 'investigating',
    clusterId: 'CLUST-2026-02',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    reportedAt: '2026-11-10T11:00:00Z',
    syncSource: 'online',
  },
  {
    id: 'REP-2026-301',
    sourceId: 'JS-UP-2391',
    reporterName: 'Geeta Devi (Anganwadi Worker)',
    reporterPhone: '+91 94500 11223',
    issues: ['discoloration_turbid'],
    severity: 'medium',
    description: 'Rusty tap water reported.',
    photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?w=600&auto=format&fit=crop',
    location: {
      latitude: 26.8468,
      longitude: 80.9463,
      address: 'Anganwadi Campus, Bakshi Ka Talab',
      accuracyMeters: 8,
    },
    matchedDistanceMeters: 14,
    status: 'verified_closed',
    clusterId: 'CLUST-2026-03',
    assignedWorkerId: 'FW-101',
    assignedWorkerName: 'Ramesh Kumar',
    reportedAt: '2026-11-04T10:00:00Z',
    syncSource: 'online',
  },
];

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'state.json');

class InMemoryStore {
  private sources: WaterSource[] = [];
  private reports: CitizenReport[] = [];
  private clusters: IncidentCluster[] = [];
  private workers: FieldWorker[] = [];
  private equipment: EquipmentResource[] = [];
  private users: UserAccount[] = [];

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed.sources) &&
          Array.isArray(parsed.reports) &&
          Array.isArray(parsed.clusters) &&
          Array.isArray(parsed.workers)
        ) {
          this.sources = parsed.sources;
          this.reports = parsed.reports;
          this.clusters = parsed.clusters;
          this.workers = parsed.workers;
          this.equipment = Array.isArray(parsed.equipment) ? parsed.equipment : JSON.parse(JSON.stringify(SEED_EQUIPMENT));
          this.users = Array.isArray(parsed.users) ? parsed.users : JSON.parse(JSON.stringify(SEED_USERS));
          return;
        }
      }
    } catch (err) {
      console.warn('Persisted state file unreadable, falling back to clean seed data:', err);
    }
    this.reset(false);
  }

  private persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(
          {
            sources: this.sources,
            reports: this.reports,
            clusters: this.clusters,
            workers: this.workers,
            equipment: this.equipment,
            users: this.users,
            savedAt: new Date().toISOString(),
          },
          null,
          2
        ),
        'utf-8'
      );
    } catch (err) {
      console.error('Failed to persist state to disk:', err);
    }
  }

  reset(persistToDisk: boolean = true) {
    const now = Date.now();
    this.sources = shiftSeedTimes(SEED_SOURCES, now);
    this.reports = shiftSeedTimes(SEED_REPORTS, now);
    this.clusters = shiftSeedTimes(SEED_CLUSTERS, now);
    this.workers = shiftSeedTimes(SEED_WORKERS, now);
    this.equipment = shiftSeedTimes(SEED_EQUIPMENT, now);
    this.users = JSON.parse(JSON.stringify(SEED_USERS));
    if (persistToDisk) {
      this.persist();
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PRIORITY 1: SINGLE AUTHORITATIVE WORKER RECORD & INSTANT DATA PROPAGATION
  // ─────────────────────────────────────────────────────────────────────────────

  getFieldWorkers(): FieldWorker[] {
    return this.workers;
  }

  getWorkerById(id: string): FieldWorker | undefined {
    return this.workers.find((w) => w.id === id);
  }

  createWorker(data: {
    name: string;
    role: string;
    phone: string;
    panchayat: string;
    skills?: FieldWorker['skills'];
    location?: FieldWorker['location'];
  }): FieldWorker {
    const nextNum = 101 + this.workers.length;
    const newWorker: FieldWorker = {
      id: `FW-${nextNum}`,
      name: data.name.trim(),
      role: data.role.trim(),
      phone: data.phone.trim(),
      panchayat: data.panchayat.trim(),
      skills: data.skills && data.skills.length > 0 ? data.skills : ['ftk_testing', 'chlorination'],
      status: 'available',
      location: data.location || {
        latitude: 26.9124,
        longitude: 75.7873,
        address: `${data.panchayat} Field Office`,
      },
      activeTasksCount: 0,
      resolvedTasksCount: 0,
      updatedAt: new Date().toISOString(),
    };

    this.workers.push(newWorker);
    this.persist();
    return newWorker;
  }

  /**
   * Authoritative Worker Profile Update:
   * When worker name/role changes, immediately synchronizes:
   * 1. Authoritative worker record
   * 2. All clusters where assignedWorkerId === worker.id
   * 3. All citizen reports where assignedWorkerId === worker.id
   * 4. All resolution records where verifiedByWorkerId === worker.id
   * 5. Linked user authentication accounts
   */
  updateWorker(id: string, updates: Partial<FieldWorker>): FieldWorker | null {
    const worker = this.workers.find((w) => w.id === id);
    if (!worker) return null;

    const previousName = worker.name;
    const nameChanged = updates.name && updates.name.trim() !== '' && updates.name.trim() !== previousName;

    // Apply updates
    if (updates.name !== undefined) worker.name = updates.name.trim();
    if (updates.role !== undefined) worker.role = updates.role.trim();
    if (updates.phone !== undefined) worker.phone = updates.phone.trim();
    if (updates.panchayat !== undefined) worker.panchayat = updates.panchayat.trim();
    if (updates.skills !== undefined) worker.skills = updates.skills;
    if (updates.status !== undefined) worker.status = updates.status;
    if (updates.location !== undefined) worker.location = updates.location;
    worker.updatedAt = new Date().toISOString();

    // Propagate to all dependent entities
    if (nameChanged) {
      const newName = worker.name;

      // 1. Sync Clusters
      for (const cluster of this.clusters) {
        if (cluster.assignedWorkerId === worker.id) {
          cluster.assignedWorkerName = newName;
          // Add non-destructive audit notice
          cluster.auditTrail.push({
            step: cluster.auditTrail.length + 1,
            title: 'Assigned Personnel Profile Synchronized',
            detail: `Authoritative personnel record updated: ${previousName} -> ${newName} (${worker.role}).`,
            timestamp: new Date().toISOString(),
            actor: 'System Integrity Engine',
          });
        }
        if (cluster.resolution && cluster.resolution.verifiedByWorkerId === worker.id) {
          cluster.resolution.verifiedByWorkerName = newName;
        }
      }

      // 2. Sync Reports
      for (const report of this.reports) {
        if (report.assignedWorkerId === worker.id) {
          report.assignedWorkerName = newName;
        }
      }

      // 3. Sync User Accounts
      for (const user of this.users) {
        if (user.workerId === worker.id) {
          user.name = newName;
          if (worker.phone) user.phone = worker.phone;
          if (worker.panchayat) user.panchayat = worker.panchayat;
        }
      }
    }

    this.persist();
    return worker;
  }

  deleteWorker(id: string): { success: boolean; error?: string } {
    const worker = this.workers.find((w) => w.id === id);
    if (!worker) return { success: false, error: 'Worker not found' };
    if (worker.activeTasksCount > 0) {
      return { success: false, error: 'Cannot remove worker with active assignments' };
    }

    this.workers = this.workers.filter((w) => w.id !== id);
    this.persist();
    return { success: true };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // WATER SOURCES
  // ─────────────────────────────────────────────────────────────────────────────

  getSources(): WaterSource[] {
    return this.sources;
  }

  getSourceById(id: string): WaterSource | undefined {
    return this.sources.find((s) => s.id.toUpperCase() === id.toUpperCase());
  }

  getSourceDetails(id: string): (WaterSource & {
    relatedReports: CitizenReport[];
    recentClusters: IncidentCluster[];
    inspectionHistory: Array<{
      clusterId: string;
      date: string;
      inspectorName: string;
      status: string;
      riskScore: number;
      riskLevel: string;
      initialFTK?: any;
      remedyApplied?: string;
      resolutionDate?: string;
      verifiedCompliance?: string;
    }>;
    resolutionHistory: Array<{
      clusterId: string;
      completedAt: string;
      verifiedByWorkerName: string;
      remedyType: string;
      actionTaken: string;
      initialFTK?: any;
      postRepairFTK?: any;
      notes?: string;
      repairProofPhotoUrl?: string;
    }>;
    responsibleAuthority: {
      vwscSecretary: string;
      panchayatPaniSamiti: string;
      blockEngineer: string;
      districtMission: string;
      contactPhone: string;
    };
    currentVerificationStatus: string;
  }) | null {
    const source = this.getSourceById(id);
    if (!source) return null;

    const relatedReports = this.reports.filter((r) => r.sourceId?.toUpperCase() === id.toUpperCase());
    const recentClusters = this.clusters.filter((c) => c.sourceId?.toUpperCase() === id.toUpperCase());

    // Build structured inspection history
    const inspectionHistory = recentClusters.map((c) => ({
      clusterId: c.id,
      date: c.timestamps?.arrivalOrStartTime || c.createdAt,
      inspectorName: c.assignedWorkerName || 'District Field Unit',
      status: c.status,
      riskScore: c.riskScore,
      riskLevel: c.riskLevel,
      initialFTK: c.resolution?.initialFTK || (c.sourceId === source.id ? source.lastFTKResult : undefined),
      remedyApplied: c.resolution?.actionTaken,
      resolutionDate: c.resolution?.completedAt,
      verifiedCompliance: c.resolution?.postRepairFTK?.overallVerdict || (source.status === 'safe' ? 'POTABLE_SAFE' : 'UNSAFE'),
    }));

    // Build resolution records
    const resolutionHistory = recentClusters
      .filter((c) => c.resolution)
      .map((c) => ({
        clusterId: c.id,
        completedAt: c.resolution!.completedAt,
        verifiedByWorkerName: c.resolution!.verifiedByWorkerName,
        remedyType: c.resolution!.remedyType,
        actionTaken: c.resolution!.actionTaken,
        initialFTK: c.resolution!.initialFTK,
        postRepairFTK: c.resolution!.postRepairFTK,
        notes: c.resolution!.notes,
        repairProofPhotoUrl: c.resolution!.repairProofPhotoUrl,
      }));

    // Authoritative administrative hierarchy
    const responsibleAuthority = {
      vwscSecretary: `Panchayat Sachiv, ${source.location.gramPanchayat}`,
      panchayatPaniSamiti: `${source.location.gramPanchayat} Village Water & Sanitation Committee (VWSC)`,
      blockEngineer: `Assistant Engineer (AE), PHED ${source.location.block} Sub-Division`,
      districtMission: `Executive Engineer (EE), DWSM ${source.location.district}`,
      contactPhone: '+91 141 222 3456',
    };

    return {
      ...source,
      relatedReports,
      recentClusters,
      inspectionHistory,
      resolutionHistory,
      responsibleAuthority,
      currentVerificationStatus: source.status,
    };
  }

  createSource(source: Omit<WaterSource, 'createdAt' | 'updatedAt' | 'totalIncidentsCount'>): WaterSource {
    const now = new Date().toISOString();
    const newSource: WaterSource = {
      ...source,
      totalIncidentsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.sources.unshift(newSource);
    this.persist();
    return newSource;
  }

  updateSource(id: string, updates: Partial<WaterSource>): WaterSource | null {
    const source = this.sources.find((s) => s.id.toUpperCase() === id.toUpperCase());
    if (!source) return null;
    Object.assign(source, updates, { updatedAt: new Date().toISOString() });
    this.persist();
    return source;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // CITIZEN REPORTS & POSTGIS SPATIAL CLUSTERING
  // ─────────────────────────────────────────────────────────────────────────────

  getCitizenReports(): CitizenReport[] {
    // Dynamically resolve assigned worker names to ensure single source of truth
    return this.reports.map((rep) => {
      if (rep.assignedWorkerId) {
        const worker = this.workers.find((w) => w.id === rep.assignedWorkerId);
        if (worker) {
          return { ...rep, assignedWorkerName: worker.name };
        }
      }
      return rep;
    });
  }

  getCitizenReportById(id: string): CitizenReport | undefined {
    const rep = this.reports.find((r) => r.id === id);
    if (rep && rep.assignedWorkerId) {
      const worker = this.workers.find((w) => w.id === rep.assignedWorkerId);
      if (worker) rep.assignedWorkerName = worker.name;
    }
    return rep;
  }

  getReports(): CitizenReport[] {
    return this.getCitizenReports();
  }

  getReportById(id: string): CitizenReport | undefined {
    return this.getCitizenReportById(id);
  }

  createCitizenReport(reportData: {
    sourceId?: string;
    reporterName?: string;
    reporterPhone?: string;
    issues: CitizenReport['issues'];
    severity: CitizenReport['severity'];
    description: string;
    photoUrl?: string;
    location: CitizenReport['location'];
    syncSource?: CitizenReport['syncSource'];
    clusterRadiusMeters?: number;
  }): { report: CitizenReport; cluster: IncidentCluster; isNewCluster: boolean; isPotentialDuplicate?: boolean } {
    // Validate Geographic Coordinates
    if (
      typeof reportData.location?.latitude !== 'number' ||
      typeof reportData.location?.longitude !== 'number' ||
      isNaN(reportData.location.latitude) ||
      isNaN(reportData.location.longitude) ||
      reportData.location.latitude < -90 ||
      reportData.location.latitude > 90 ||
      reportData.location.longitude < -180 ||
      reportData.location.longitude > 180
    ) {
      throw new Error('Invalid geographic coordinates: Latitude must be in [-90, 90] and Longitude in [-180, 180].');
    }

    const radiusMeters = reportData.clusterRadiusMeters && reportData.clusterRadiusMeters > 0
      ? reportData.clusterRadiusMeters
      : 150;

    let matchedSource: WaterSource | undefined;
    let distanceMeters = 999;

    if (reportData.sourceId) {
      matchedSource = this.getSourceById(reportData.sourceId);
      if (matchedSource) {
        distanceMeters = calculateDistanceMeters(
          { latitude: reportData.location.latitude, longitude: reportData.location.longitude },
          { latitude: matchedSource.location.latitude, longitude: matchedSource.location.longitude }
        );
      }
    }

    if (!matchedSource) {
      const nearest = findNearestWaterSource(
        { latitude: reportData.location.latitude, longitude: reportData.location.longitude },
        this.sources,
        radiusMeters
      );
      if (nearest && nearest.distanceMeters <= radiusMeters) {
        matchedSource = nearest.source;
        distanceMeters = nearest.distanceMeters;
      }
    }

    // Duplicate detection: Same phone or same issues within 30m in past 2 hours
    const nowTime = Date.now();
    let isPotentialDuplicate = false;
    let duplicateOfReportId: string | undefined;

    const recentReport = this.reports.find((r) => {
      const reportAgeHours = (nowTime - new Date(r.reportedAt).getTime()) / (1000 * 3600);
      if (reportAgeHours > 2) return false;
      if (reportData.reporterPhone && r.reporterPhone && r.reporterPhone === reportData.reporterPhone) {
        return true;
      }
      const dist = calculateDistanceMeters(
        { latitude: reportData.location.latitude, longitude: reportData.location.longitude },
        { latitude: r.location.latitude, longitude: r.location.longitude }
      );
      const hasOverlapIssue = reportData.issues.some((iss) => r.issues.includes(iss));
      return dist <= 30 && hasOverlapIssue;
    });

    if (recentReport) {
      isPotentialDuplicate = true;
      duplicateOfReportId = recentReport.id;
    }

    const reportId = `REP-2026-${Math.floor(100 + Math.random() * 900)}`;

    // PostGIS ST_DWithin clustering:
    // Distinguish:
    // 1. Multiple reports concerning one source -> merge into that source's active cluster.
    // 2. Separate nearby water sources -> NEVER merge reports for different registered sources, even if within radius!
    // 3. Unregistered points within radius -> cluster together under UNREGISTERED-SRC.
    let cluster = this.clusters.find((c) => {
      if (c.status === 'verified_closed') return false;
      if (matchedSource) {
        return c.sourceId.toUpperCase() === matchedSource.id.toUpperCase();
      }
      if (c.sourceId === 'UNREGISTERED-SRC') {
        return st_dwithin(
          { latitude: reportData.location.latitude, longitude: reportData.location.longitude },
          { latitude: c.center.latitude, longitude: c.center.longitude },
          radiusMeters
        );
      }
      return false;
    });

    let isNewCluster = false;

    if (cluster) {
      cluster.reportsCount += 1;
      cluster.reportIds.push(reportId);
      reportData.issues.forEach((issue) => {
        if (!cluster!.issuesSummary.includes(issue)) {
          cluster!.issuesSummary.push(issue);
        }
      });

      // Recalculate transparent multi-factor severity
      const riskCalc = calculateDetailedIncidentSeverity({
        issues: cluster.issuesSummary,
        severity: reportData.severity,
        vulnerableFacility: cluster.vulnerablePopulationTag,
        reportsCount: cluster.reportsCount,
        populationServed: matchedSource?.populationServed,
        hasPhotoEvidence: !!reportData.photoUrl,
        hasVoiceMemo: false,
      });

      cluster.riskScore = riskCalc.score;
      cluster.riskLevel = riskCalc.level;
      cluster.slaHours = riskCalc.slaHours;
      cluster.severityFactors = riskCalc.factors;

      cluster.auditTrail.push({
        step: cluster.auditTrail.length + 1,
        title: isPotentialDuplicate
          ? `Corroborating Submission #${cluster.reportsCount} (Flagged Duplicate Check)`
          : `Corroborating Report #${cluster.reportsCount}`,
        detail: `Citizen ${reportData.reporterName || 'Anonymous'} reported: ${reportData.issues.join(', ')}. Risk priority updated to ${riskCalc.score}/100 (${riskCalc.level}).${
          isPotentialDuplicate ? ` (Potential duplicate of ${duplicateOfReportId})` : ''
        }`,
        timestamp: new Date().toISOString(),
        actor: reportData.reporterName || 'Citizen Report',
      });
    } else {
      isNewCluster = true;
      const clusterId = `CLUST-2026-${Math.floor(10 + Math.random() * 90)}`;
      const vulnFacility = matchedSource ? matchedSource.vulnerableFacility : 'none';

      const riskCalc = calculateDetailedIncidentSeverity({
        issues: reportData.issues,
        severity: reportData.severity,
        vulnerableFacility: vulnFacility,
        reportsCount: 1,
        populationServed: matchedSource?.populationServed,
        hasPhotoEvidence: !!reportData.photoUrl,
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
        status: 'pending',
        slaHours: riskCalc.slaHours,
        createdAt: now.toISOString(),
        slaDeadline: slaDeadline.toISOString(),
        timestamps: {
          detectionTime: now.toISOString(),
          clusteredTime: now.toISOString(),
        },
        severityFactors: riskCalc.factors,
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
          },
        ],
      };

      this.clusters.unshift(cluster);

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
      status: cluster.status === 'pending' ? 'prioritized' : 'assigned',
      clusterId: cluster.id,
      assignedWorkerId: cluster.assignedWorkerId,
      assignedWorkerName: cluster.assignedWorkerName,
      reportedAt: new Date().toISOString(),
      syncSource: reportData.syncSource || 'online',
      isPotentialDuplicate,
      duplicateOfReportId,
    };

    this.reports.unshift(newReport);
    this.persist();

    return {
      report: newReport,
      cluster,
      isNewCluster,
      isPotentialDuplicate,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // INCIDENT CLUSTERS & WORK ORDER DISPATCH
  // ─────────────────────────────────────────────────────────────────────────────

  getClusters(): IncidentCluster[] {
    // Dynamic single-source-of-truth worker resolution & metric calculations
    const now = Date.now();
    return this.clusters.map((cluster) => {
      // 1. Authoritative worker name resolution
      if (cluster.assignedWorkerId) {
        const worker = this.workers.find((w) => w.id === cluster.assignedWorkerId);
        if (worker) {
          cluster.assignedWorkerName = worker.name;
        }
      }

      // 2. Response Metrics calculation
      const deadline = new Date(cluster.slaDeadline).getTime();
      const remainingHours = Math.round(((deadline - now) / (1000 * 3600)) * 10) / 10;
      const isClosed = cluster.status === 'verified_closed';
      const completedTime = cluster.closedAt || cluster.resolution?.completedAt;

      cluster.metrics = {
        slaRemainingHours: isClosed ? 0 : remainingHours,
        slaAdherence: completedTime ? new Date(completedTime).getTime() <= deadline : remainingHours >= 0,
      };

      return cluster;
    });
  }

  getClusterById(id: string): IncidentCluster | undefined {
    const cluster = this.clusters.find((c) => c.id === id);
    if (!cluster) return undefined;

    if (cluster.assignedWorkerId) {
      const worker = this.workers.find((w) => w.id === cluster.assignedWorkerId);
      if (worker) {
        cluster.assignedWorkerName = worker.name;
      }
    }
    return cluster;
  }

  assignCluster(clusterId: string, workerId: string): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    const worker = this.workers.find((w) => w.id === workerId);
    if (!cluster || !worker) return null;

    if (!canTransitionCluster(cluster.status, 'assigned')) {
      throw new Error(`Cannot assign incident in status '${cluster.status}'`);
    }

    // Release old worker if reassigning
    if (cluster.assignedWorkerId && cluster.assignedWorkerId !== worker.id) {
      const oldWorker = this.workers.find((w) => w.id === cluster.assignedWorkerId);
      if (oldWorker && oldWorker.activeTasksCount > 0) {
        oldWorker.activeTasksCount -= 1;
        if (oldWorker.activeTasksCount === 0) oldWorker.status = 'available';
      }
    }

    cluster.status = 'assigned';
    cluster.assignedWorkerId = worker.id;
    cluster.assignedWorkerName = worker.name;
    if (!cluster.timestamps) cluster.timestamps = { detectionTime: cluster.createdAt, clusteredTime: cluster.createdAt };
    cluster.timestamps.assignmentTime = new Date().toISOString();

    worker.activeTasksCount += 1;
    worker.status = 'busy';

    // Update associated citizen reports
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

    this.persist();
    return cluster;
  }

  acknowledgeCluster(clusterId: string, workerId: string): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    if (!cluster) return null;

    if (cluster.assignedWorkerId !== workerId) {
      throw new Error('Task is not assigned to this worker');
    }

    if (!canTransitionCluster(cluster.status, 'acknowledged')) {
      throw new Error(`Cannot acknowledge task in status '${cluster.status}'`);
    }

    cluster.status = 'acknowledged';
    if (!cluster.timestamps) cluster.timestamps = { detectionTime: cluster.createdAt, clusteredTime: cluster.createdAt };
    cluster.timestamps.acknowledgementTime = new Date().toISOString();

    cluster.auditTrail.push({
      step: cluster.auditTrail.length + 1,
      title: 'Work Order Acknowledged',
      detail: `Personnel ${cluster.assignedWorkerName || workerId} confirmed receipt of work order. Transit en route.`,
      timestamp: new Date().toISOString(),
      actor: cluster.assignedWorkerName || 'Field Personnel',
    });

    this.persist();
    return cluster;
  }

  startClusterProgress(clusterId: string, workerId: string): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    if (!cluster) return null;

    if (!canTransitionCluster(cluster.status, 'in_progress')) {
      throw new Error(`Cannot start progress on task in status '${cluster.status}'`);
    }

    cluster.status = 'in_progress';
    if (!cluster.timestamps) cluster.timestamps = { detectionTime: cluster.createdAt, clusteredTime: cluster.createdAt };
    cluster.timestamps.arrivalOrStartTime = new Date().toISOString();

    cluster.auditTrail.push({
      step: cluster.auditTrail.length + 1,
      title: 'On-Site Investigation Started',
      detail: 'Inspector arrived at water point and initiated BIS 10500 field reagent tests.',
      timestamp: new Date().toISOString(),
      actor: cluster.assignedWorkerName || 'Field Personnel',
    });

    this.persist();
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

    if (!canTransitionCluster(cluster.status, 'repaired')) {
      throw new Error(`Cannot submit resolution for task in status '${cluster.status}'`);
    }

    // Always fetch latest authoritative worker name
    const worker = this.workers.find((w) => w.id === data.workerId);
    const authoritativeName = worker ? worker.name : data.workerName;

    const evaluatedInitial = evaluateFTKResults(data.initialFTK);
    const evaluatedPost = data.postRepairFTK ? evaluateFTKResults(data.postRepairFTK) : undefined;

    cluster.status = 'repaired';
    if (!cluster.timestamps) cluster.timestamps = { detectionTime: cluster.createdAt, clusteredTime: cluster.createdAt };
    cluster.timestamps.completionTime = new Date().toISOString();

    cluster.resolution = {
      verifiedByWorkerId: data.workerId,
      verifiedByWorkerName: authoritativeName,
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
      actor: authoritativeName,
    });

    this.persist();
    return cluster;
  }

  verifyAndCloseCluster(clusterId: string, approvedBy: string = 'Executive Engineer'): IncidentCluster | null {
    const cluster = this.clusters.find((c) => c.id === clusterId);
    if (!cluster) return null;

    if (!canTransitionCluster(cluster.status, 'verified_closed')) {
      throw new Error(`Cannot close incident from status '${cluster.status}'`);
    }

    cluster.status = 'verified_closed';
    cluster.closedAt = new Date().toISOString();
    if (!cluster.timestamps) cluster.timestamps = { detectionTime: cluster.createdAt, clusteredTime: cluster.createdAt };
    cluster.timestamps.verifiedClosedTime = new Date().toISOString();

    // Release worker workload
    if (cluster.assignedWorkerId) {
      const worker = this.workers.find((w) => w.id === cluster.assignedWorkerId);
      if (worker && worker.activeTasksCount > 0) {
        worker.activeTasksCount -= 1;
        worker.resolvedTasksCount += 1;
        if (worker.activeTasksCount === 0) worker.status = 'available';
      }
    }

    // Release any allocated equipment
    for (const eq of this.equipment) {
      if (eq.allocatedToClusterId === cluster.id) {
        eq.status = 'available';
        eq.allocatedToClusterId = undefined;
        eq.allocatedToWorkerId = undefined;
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

    this.persist();
    return cluster;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // EQUIPMENT & RESOURCES
  // ─────────────────────────────────────────────────────────────────────────────

  getEquipment(): EquipmentResource[] {
    return this.equipment;
  }

  allocateEquipment(
    equipmentId: string,
    clusterId: string,
    workerId?: string
  ): { item?: EquipmentResource; conflict?: boolean } {
    const item = this.equipment.find((e) => e.id === equipmentId);
    if (!item) return { item: undefined };
    if (item.status === 'allocated' && item.allocatedToClusterId !== clusterId) {
      return { item, conflict: true };
    }
    item.status = 'allocated';
    item.allocatedToClusterId = clusterId;
    item.allocatedToWorkerId = workerId;
    item.updatedAt = new Date().toISOString();
    this.persist();
    return { item, conflict: false };
  }

  releaseEquipment(equipmentId: string): EquipmentResource | null {
    const item = this.equipment.find((e) => e.id === equipmentId);
    if (!item) return null;
    item.status = 'available';
    item.allocatedToClusterId = undefined;
    item.allocatedToWorkerId = undefined;
    item.updatedAt = new Date().toISOString();
    this.persist();
    return item;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // OPERATIONAL ESCALATIONS
  // ─────────────────────────────────────────────────────────────────────────────

  getEscalations(): OperationalEscalation[] {
    return checkClusterEscalations(this.clusters);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // USER ACCOUNTS
  // ─────────────────────────────────────────────────────────────────────────────

  getUsers(): UserAccount[] {
    return this.users;
  }

  getUserById(id: string): UserAccount | undefined {
    return this.users.find((u) => u.id === id);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // DASHBOARD ANALYTICS & METRICS
  // ─────────────────────────────────────────────────────────────────────────────

  getAnalytics() {
    const totalSources = this.sources.length;
    const safeSources = this.sources.filter((s) => s.status === 'safe').length;
    const totalReports = this.reports.length;
    const totalClusters = this.clusters.length;
    const activeClusters = this.clusters.filter((c) => c.status !== 'verified_closed').length;
    const criticalClusters = this.clusters.filter(
      (c) => c.riskLevel === 'CRITICAL' && c.status !== 'verified_closed'
    ).length;
    const resolvedClusters = this.clusters.filter((c) => c.status === 'verified_closed').length;

    const escalations = this.getEscalations();
    const availableEquipment = this.equipment.filter((e) => e.status === 'available').length;
    const allocatedEquipment = this.equipment.filter((e) => e.status === 'allocated').length;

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
      escalationsCount: escalations.length,
      availableEquipment,
      allocatedEquipment,
      activeWorkersCount: this.workers.length,
      availableWorkersCount: this.workers.filter((w) => w.activeTasksCount === 0).length,
    };
  }
}

export const db = new InMemoryStore();
