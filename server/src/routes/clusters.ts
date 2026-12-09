import { Router, Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { canActOnWorkOrder, requireAuth, requireRole } from '../auth';
import { FieldVerificationSubmissionSchema } from '../validation';
import { z } from 'zod';

const router = Router();

// Only the worker assigned to the work order, or an admin, may move it through the field lifecycle.
function requireWorkOrderAccess(req: Request, res: Response, next: NextFunction) {
  const cluster = db.getClusterById(req.params.id);
  if (!cluster) {
    return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
  }
  if (!canActOnWorkOrder(req.user!, cluster.assignedWorkerId)) {
    return res.status(403).json({ success: false, error: 'Only the assigned field worker or an administrator can update this work order.' });
  }
  next();
}

function actingWorkerId(req: Request): string | undefined {
  if (req.user?.role !== 'admin') return req.user?.workerId;
  return req.body.workerId || db.getClusterById(req.params.id)?.assignedWorkerId;
}

// GET all incident clusters (with operational filters and configurable radius)
router.get('/', (req: Request, res: Response) => {
  const { status, riskLevel, sourceType, panchayat, startDate, endDate, radiusMeters } = req.query;
  let clusters = db.getClusters();

  // Validate coordinates
  clusters = clusters.filter((c) => {
    const lat = c.center.latitude;
    const lng = c.center.longitude;
    return typeof lat === 'number' && typeof lng === 'number' && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  });

  if (status && status !== 'all') {
    clusters = clusters.filter((c) => c.status === status);
  }
  if (riskLevel && riskLevel !== 'all') {
    clusters = clusters.filter((c) => c.riskLevel === riskLevel);
  }
  if (sourceType && sourceType !== 'all') {
    const sources = db.getSources();
    const sourceMap = new Map(sources.map((s) => [s.id.toUpperCase(), s.type]));
    clusters = clusters.filter((c) => {
      const type = sourceMap.get(c.sourceId?.toUpperCase());
      return type === sourceType;
    });
  }
  if (panchayat && panchayat !== 'all') {
    const sources = db.getSources();
    const panchayatMap = new Map(sources.map((s) => [s.id.toUpperCase(), s.location.gramPanchayat.toLowerCase()]));
    const targetP = String(panchayat).toLowerCase();
    clusters = clusters.filter((c) => {
      const p = panchayatMap.get(c.sourceId?.toUpperCase());
      return p ? p.includes(targetP) : false;
    });
  }
  if (startDate) {
    const start = new Date(String(startDate)).getTime();
    if (!isNaN(start)) {
      clusters = clusters.filter((c) => new Date(c.createdAt).getTime() >= start);
    }
  }
  if (endDate) {
    const end = new Date(String(endDate)).getTime();
    if (!isNaN(end)) {
      clusters = clusters.filter((c) => new Date(c.createdAt).getTime() <= end);
    }
  }

  const configuredRadius = radiusMeters ? parseInt(String(radiusMeters), 10) : 150;

  res.json({
    success: true,
    count: clusters.length,
    radiusMeters: configuredRadius,
    data: clusters,
  });
});

// GET cluster by ID
router.get('/:id', (req: Request, res: Response) => {
  const cluster = db.getClusterById(req.params.id);
  if (!cluster) {
    return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
  }

  const reports = db.getCitizenReports().filter((r) => cluster.reportIds.includes(r.id));
  const source = cluster.sourceId ? db.getSourceById(cluster.sourceId) : null;

  return res.json({
    success: true,
    data: {
      ...cluster,
      reports,
      source,
    },
  });
});

// POST assign cluster to field worker
const AssignSchema = z.object({
  workerId: z.string().min(1, 'Worker ID is required'),
});

router.post('/:id/assign', requireAuth, requireRole(['admin']), (req: Request, res: Response) => {
  const parseResult = AssignSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ success: false, errors: parseResult.error.format() });
  }

  try {
    const updated = db.assignCluster(req.params.id, parseResult.data.workerId);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Cluster or Field Worker not found.' });
    }

    return res.json({
      success: true,
      message: `Cluster assigned to ${updated.assignedWorkerName}.`,
      data: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST acknowledge assignment (Worker state machine transition)
router.post('/:id/acknowledge', requireAuth, requireWorkOrderAccess, (req: Request, res: Response) => {
  const workerId = actingWorkerId(req);
  if (!workerId) {
    return res.status(400).json({ success: false, error: 'workerId is required' });
  }

  try {
    const updated = db.acknowledgeCluster(req.params.id, workerId);
    if (!updated) {
      return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    }
    return res.json({
      success: true,
      message: 'Work order acknowledged. Personnel dispatched on-site.',
      data: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST mark task in progress / arrived on-site
router.post('/:id/start-progress', requireAuth, requireWorkOrderAccess, (req: Request, res: Response) => {
  const workerId = actingWorkerId(req);
  if (!workerId) {
    return res.status(400).json({ success: false, error: 'workerId is required' });
  }

  try {
    const updated = db.startClusterProgress(req.params.id, workerId);
    if (!updated) {
      return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    }
    return res.json({
      success: true,
      message: 'Investigation in progress. FTK chemical testing underway.',
      data: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST submit field inspection, FTK results, and maintenance remedy
router.post('/:id/resolve', requireAuth, requireWorkOrderAccess, (req: Request, res: Response) => {
  const parseResult = FieldVerificationSubmissionSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ success: false, errors: parseResult.error.format() });
  }

  const submission =
    req.user!.role === 'admin' ? parseResult.data : { ...parseResult.data, workerId: req.user!.workerId ?? parseResult.data.workerId };

  try {
    const updated = db.submitFieldInspectionAndFTK(req.params.id, submission);
    if (!updated) {
      return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    }

    return res.json({
      success: true,
      message: 'Field inspection and FTK verification submitted successfully.',
      data: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST verify and close cluster (Authority sign-off)
const VerifyCloseSchema = z.object({
  approvedBy: z.string().min(1).default('Executive Engineer (District)'),
});

router.post('/:id/verify-close', requireAuth, requireRole(['admin']), (req: Request, res: Response) => {
  const parseResult = VerifyCloseSchema.safeParse(req.body);
  const approvedBy = parseResult.success ? parseResult.data.approvedBy : 'Executive Engineer';

  try {
    const updated = db.verifyAndCloseCluster(req.params.id, approvedBy);
    if (!updated) {
      return res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    }

    return res.json({
      success: true,
      message: 'Incident verified, closed, and citizen resolution notification broadcasted.',
      data: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
