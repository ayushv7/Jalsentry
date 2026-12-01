import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth, requireRole } from '../auth';

const router = Router();

// GET all field workers
router.get('/', (req: Request, res: Response) => {
  const workers = db.getFieldWorkers();
  res.json({ success: true, count: workers.length, data: workers });
});

// GET single worker by ID
router.get('/:id', (req: Request, res: Response) => {
  const worker = db.getWorkerById(req.params.id);
  if (!worker) {
    return res.status(404).json({ success: false, error: 'Worker not found' });
  }
  res.json({ success: true, data: worker });
});

// POST register new worker (Admin / Authority only)
router.post('/', requireAuth, requireRole(['admin']), (req: Request, res: Response) => {
  const { name, role, phone, panchayat, skills, location } = req.body;

  if (!name || !phone || !panchayat) {
    return res.status(400).json({
      success: false,
      error: 'Name, phone number, and gram panchayat are required to register field personnel.',
    });
  }

  const newWorker = db.createWorker({
    name,
    role: role || 'Jal Sahayak (Field Personnel)',
    phone,
    panchayat,
    skills,
    location,
  });

  res.status(201).json({
    success: true,
    message: `Worker ${newWorker.id} (${newWorker.name}) registered successfully.`,
    data: newWorker,
  });
});

// PUT / PATCH update worker profile (Name change, phone, role, skills)
// This updates the single authoritative worker record and propagates throughout clusters, reports, and audit trails
router.put('/:id', requireAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  // Authorization check: Admin or the worker themself
  if (req.user && req.user.role !== 'admin' && req.user.workerId !== id) {
    return res.status(403).json({
      success: false,
      error: 'Unauthorized: Only an Administrator or the assigned worker can modify this profile.',
    });
  }

  const updatedWorker = db.updateWorker(id, updates);
  if (!updatedWorker) {
    return res.status(404).json({ success: false, error: 'Worker not found' });
  }

  res.json({
    success: true,
    message: `Authoritative record for ${updatedWorker.id} updated and synchronized across all active assignments.`,
    data: updatedWorker,
  });
});

// DELETE decommission worker
router.delete('/:id', requireAuth, requireRole(['admin']), (req: Request, res: Response) => {
  const result = db.deleteWorker(req.params.id);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json({ success: true, message: 'Worker record archived successfully.' });
});

export default router;
