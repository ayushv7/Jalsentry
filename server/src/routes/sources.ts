import { Router, Request, Response } from 'express';
import { db } from '../db';
import { WaterSourceCreationSchema } from '../validation';

const router = Router();

// GET all water sources
router.get('/', (req: Request, res: Response) => {
  const { status, type, panchayat } = req.query;
  let sources = db.getSources();

  if (status) {
    sources = sources.filter((s) => s.status === status);
  }
  if (type) {
    sources = sources.filter((s) => s.type === type);
  }
  if (panchayat) {
    sources = sources.filter((s) =>
      s.location.gramPanchayat.toLowerCase().includes(String(panchayat).toLowerCase())
    );
  }

  res.json({ success: true, count: sources.length, data: sources });
});

// GET single water source by ID
router.get('/:id', (req: Request, res: Response) => {
  const source = db.getSourceById(req.params.id);
  if (!source) {
    res.status(404).json({ success: false, message: `Water source ${req.params.id} not found.` });
    return;
  }

  // Also fetch related clusters
  const clusters = db.getClusters().filter((c) => c.sourceId.toUpperCase() === req.params.id.toUpperCase());

  res.json({
    success: true,
    data: {
      ...source,
      recentClusters: clusters,
    },
  });
});

// POST create new water source
router.post('/', (req: Request, res: Response) => {
  const parseResult = WaterSourceCreationSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const existing = db.getSourceById(parseResult.data.id);
  if (existing) {
    res.status(409).json({ success: false, message: `Water source with ID ${parseResult.data.id} already exists.` });
    return;
  }

  const qrPayload = `https://jalsentry.gov.in/source/${parseResult.data.id.toUpperCase()}`;
  const created = db.createSource({
    ...parseResult.data,
    qrPayload,
  });

  res.status(201).json({ success: true, data: created });
});

export default router;

