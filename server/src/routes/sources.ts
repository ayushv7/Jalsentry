import { Router, Request, Response } from 'express';
import { db } from '../db';
import { requireAuth, requireRole } from '../auth';
import { WaterSourceCreationSchema } from '../validation';

const router = Router();

// GET all water sources (with operational and geospatial filters)
router.get('/', (req: Request, res: Response) => {
  const { status, type, panchayat, district, state, verificationStatus, bbox } = req.query;
  let sources = db.getSources();

  // Validate coordinates of sources
  sources = sources.filter((s) => {
    const lat = s.location.latitude;
    const lng = s.location.longitude;
    return typeof lat === 'number' && typeof lng === 'number' && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  });

  if (status && status !== 'all') {
    sources = sources.filter((s) => s.status === status);
  }
  if (type && type !== 'all') {
    sources = sources.filter((s) => s.type === type);
  }
  if (panchayat && panchayat !== 'all') {
    sources = sources.filter((s) =>
      s.location.gramPanchayat.toLowerCase().includes(String(panchayat).toLowerCase())
    );
  }
  if (district && district !== 'all') {
    sources = sources.filter((s) =>
      s.location.district.toLowerCase().includes(String(district).toLowerCase())
    );
  }
  if (state && state !== 'all') {
    sources = sources.filter((s) =>
      s.location.state.toLowerCase().includes(String(state).toLowerCase())
    );
  }
  if (verificationStatus && verificationStatus !== 'all') {
    sources = sources.filter((s) => {
      const compliance = s.lastFTKResult?.compliance?.toLowerCase();
      return compliance === String(verificationStatus).toLowerCase();
    });
  }

  // Geospatial bounding box filter: bbox=minLat,minLng,maxLat,maxLng
  if (bbox && typeof bbox === 'string') {
    const parts = bbox.split(',').map((p) => parseFloat(p.trim()));
    if (parts.length === 4 && !parts.some(isNaN)) {
      const [minLat, minLng, maxLat, maxLng] = parts;
      sources = sources.filter(
        (s) =>
          s.location.latitude >= minLat &&
          s.location.latitude <= maxLat &&
          s.location.longitude >= minLng &&
          s.location.longitude <= maxLng
      );
    }
  }

  res.json({ success: true, count: sources.length, data: sources });
});

// GET single water source by ID (with full details, complaints, inspections, and responsible authority)
router.get('/:id', (req: Request, res: Response) => {
  const sourceDetails = db.getSourceDetails(req.params.id);
  if (!sourceDetails) {
    res.status(404).json({ success: false, message: `Water source ${req.params.id} not found.` });
    return;
  }

  res.json({
    success: true,
    data: sourceDetails,
  });
});

// POST create new water source
router.post('/', requireAuth, requireRole(['admin']), (req: Request, res: Response) => {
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

