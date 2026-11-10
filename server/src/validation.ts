import { z } from 'zod';

export const CitizenReportSchema = z.object({
  sourceId: z.string().optional(),
  reporterName: z.string().min(1, 'Name is required').default('Concerned Citizen'),
  reporterPhone: z.string().optional(),
  issues: z.array(
    z.enum([
      'discoloration_turbid',
      'foul_odour',
      'chemical_taste',
      'pipe_leakage_sewage',
      'health_symptoms',
      'pump_breakdown',
    ])
  ).min(1, 'Select at least one water issue'),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  description: z.string().default('Citizen reported an anomaly with the water quality.'),
  photoUrl: z.string().optional(),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.string().optional(),
    accuracyMeters: z.number().optional(),
  }),
  syncSource: z.enum(['online', 'offline_sync']).default('online'),
});

export const BatchOfflineSyncSchema = z.object({
  reports: z.array(CitizenReportSchema).min(1, 'At least one offline report is required'),
});

export const FTKResultSchema = z.object({
  ph: z.number().min(0).max(14),
  turbidity: z.number().min(0).max(100),
  tds: z.number().min(0).max(5000),
  residualChlorine: z.number().min(0).max(10),
  coliformH2S: z.enum(['Negative', 'Positive']),
  nitrate: z.number().min(0).max(500),
  fluoride: z.number().min(0).max(20),
  iron: z.number().optional(),
  arsenic: z.number().optional(),
});

export const FieldVerificationSubmissionSchema = z.object({
  workerId: z.string().min(1),
  workerName: z.string().min(1),
  initialFTK: FTKResultSchema,
  actionTaken: z.string().min(5, 'Action description required'),
  remedyType: z.enum([
    'shock_chlorination',
    'pipeline_repair',
    'pump_replacement',
    'valve_servicing',
    'source_isolation',
  ]),
  repairProofPhotoUrl: z.string().optional(),
  postRepairFTK: FTKResultSchema.optional(),
  notes: z.string().default('Field inspection and verification performed.'),
});

export const WaterSourceCreationSchema = z.object({
  id: z.string().min(3),
  name: z.string().min(3),
  type: z.enum([
    'handpump',
    'public_tap',
    'borewell',
    'overhead_tank',
    'community_well',
    'school_tap',
  ]),
  status: z.enum(['safe', 'under_inspection', 'contaminated', 'maintenance', 'decommissioned']).default('safe'),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    address: z.string(),
    gramPanchayat: z.string(),
    ward: z.string(),
    block: z.string(),
    district: z.string(),
    state: z.string(),
  }),
  vulnerableFacility: z.enum([
    'school',
    'anganwadi',
    'primary_health_center',
    'community_center',
    'residential_cluster',
    'none',
  ]).default('none'),
  installedYear: z.number().min(1950).max(2030),
  depthMeters: z.number().optional(),
  populationServed: z.number().min(1),
});

