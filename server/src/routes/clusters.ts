import { Router, Request, Response } from 'express';
import { db } from '../db';
import { FieldVerificationSubmissionSchema } from '../validation';
import { z } from 'zod';

const router = Router();

// GET all incident clusters
router.get('/', (req: Request, res: Response) => {
  const { status, riskLevel } = req.query;
  let clusters = db.getClusters();

  if (status) {
    clusters = clusters.filter((c) => c.status === status);
  }
  if (riskLevel) {
    clusters = clusters.filter((c) => c.riskLevel === riskLevel);
  }

  res.json({ success: true, count: clusters.length, data: clusters });
});

// GET cluster by ID
router.get('/:id', (req: Request, res: Response) => {
  const cluster = db.getClusterById(req.params.id);
  if (!cluster) {
    res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    return;
  }

  const reports = db.getReports().filter((r) => cluster.reportIds.includes(r.id));
  const source = cluster.sourceId ? db.getSourceById(cluster.sourceId) : null;

  res.json({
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

router.post('/:id/assign', (req: Request, res: Response) => {
  const parseResult = AssignSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const updated = db.assignCluster(req.params.id, parseResult.data.workerId);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Cluster or Field Worker not found.' });
    return;
  }

  res.json({
    success: true,
    message: `Cluster assigned to ${updated.assignedWorkerName}.`,
    data: updated,
  });
});

// POST submit field inspection, FTK results, and maintenance remedy
router.post('/:id/resolve', (req: Request, res: Response) => {
  const parseResult = FieldVerificationSubmissionSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const updated = db.submitFieldInspectionAndFTK(req.params.id, parseResult.data);
  if (!updated) {
    res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    return;
  }

  res.json({
    success: true,
    message: 'Field inspection and FTK verification submitted successfully.',
    data: updated,
  });
});

// POST verify and close cluster (Authority sign-off)
const VerifyCloseSchema = z.object({
  approvedBy: z.string().min(1).default('Executive Engineer (District)'),
});

router.post('/:id/verify-close', (req: Request, res: Response) => {
  const parseResult = VerifyCloseSchema.safeParse(req.body);
  const approvedBy = parseResult.success ? parseResult.data.approvedBy : 'Executive Engineer';

  const updated = db.verifyAndCloseCluster(req.params.id, approvedBy);
  if (!updated) {
    res.status(404).json({ success: false, message: `Cluster ${req.params.id} not found.` });
    return;
  }

  res.json({
    success: true,
    message: 'Incident verified, closed, and citizen resolution notification broadcasted.',
    data: updated,
  });
});

export default router;

