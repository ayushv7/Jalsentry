import { Router, Request, Response } from 'express';
import { db } from '../db';

const router = Router();

// GET all field workers
router.get('/', (req: Request, res: Response) => {
  const workers = db.getFieldWorkers();
  res.json({ success: true, count: workers.length, data: workers });
});

export default router;

