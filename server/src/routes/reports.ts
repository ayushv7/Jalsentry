import { Router, Request, Response } from 'express';
import { db } from '../db';
import { CitizenReportSchema, BatchOfflineSyncSchema } from '../validation';

const router = Router();

// GET all reports
router.get('/', (req: Request, res: Response) => {
  const { sourceId, status, severity } = req.query;
  let reports = db.getReports();

  if (sourceId) {
    reports = reports.filter((r) => r.sourceId?.toUpperCase() === String(sourceId).toUpperCase());
  }
  if (status) {
    reports = reports.filter((r) => r.status === status);
  }
  if (severity) {
    reports = reports.filter((r) => r.severity === severity);
  }

  res.json({ success: true, count: reports.length, data: reports });
});

// GET single report by ID (with tracking timeline)
router.get('/:id', (req: Request, res: Response) => {
  const report = db.getReportById(req.params.id);
  if (!report) {
    res.status(404).json({ success: false, message: `Report ${req.params.id} not found.` });
    return;
  }

  const cluster = report.clusterId ? db.getClusterById(report.clusterId) : null;
  const source = report.sourceId ? db.getSourceById(report.sourceId) : null;

  res.json({
    success: true,
    data: {
      ...report,
      cluster,
      source,
    },
  });
});

// POST submit a citizen report (triggers ST_DWithin clustering & risk score)
router.post('/', (req: Request, res: Response) => {
  const parseResult = CitizenReportSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const { report, cluster, isNewCluster } = db.createCitizenReport(parseResult.data);

  res.status(201).json({
    success: true,
    message: isNewCluster
      ? 'Report registered and new incident cluster initialized.'
      : 'Report registered and clustered with nearby active complaints via PostGIS ST_DWithin.',
    data: {
      report,
      cluster,
      isNewCluster,
    },
  });
});

// POST batch offline sync (offline-first simulation)
router.post('/sync-offline', (req: Request, res: Response) => {
  const parseResult = BatchOfflineSyncSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const syncedReports = [];
  for (const item of parseResult.data.reports) {
    const result = db.createCitizenReport({
      ...item,
      syncSource: 'offline_sync',
    });
    syncedReports.push(result);
  }

  res.status(200).json({
    success: true,
    message: `Successfully synchronized ${syncedReports.length} offline report(s).`,
    count: syncedReports.length,
    data: syncedReports,
  });
});

export default router;

