import { Router, Request, Response } from 'express';
import { db } from '../db';
import { CitizenReportSchema, BatchOfflineSyncSchema } from '../validation';
import { requireAuth, requireRole } from '../auth';
import { reportLimiter } from '../rateLimit';

const router = Router();

const STAFF_ROLES = ['admin', 'field_inspector', 'field_worker'] as const;

function maskPhone(phone?: string): string | undefined {
  if (!phone) return phone;
  const digits = phone.replace(/\D/g, '');
  return digits.length > 4 ? `••••• ${digits.slice(-4)}` : '••••';
}

// GET all reports (staff only: contains reporter contact details)
router.get('/', requireAuth, requireRole([...STAFF_ROLES]), (req: Request, res: Response) => {
  const { sourceId, status, severity, panchayat, startDate, endDate, unverifiedOnly } = req.query;
  let reports = db.getReports();

  // Validate coordinates
  reports = reports.filter((r) => {
    const lat = r.location?.latitude;
    const lng = r.location?.longitude;
    return typeof lat === 'number' && typeof lng === 'number' && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  });

  if (sourceId && sourceId !== 'all') {
    reports = reports.filter((r) => r.sourceId?.toUpperCase() === String(sourceId).toUpperCase());
  }
  if (status && status !== 'all') {
    reports = reports.filter((r) => r.status === status);
  }
  if (severity && severity !== 'all') {
    reports = reports.filter((r) => r.severity === severity);
  }
  if (panchayat && panchayat !== 'all') {
    const panchayatStr = String(panchayat).toLowerCase();
    reports = reports.filter((r) => {
      const addr = (r.location.address || '').toLowerCase();
      return addr.includes(panchayatStr);
    });
  }
  if (startDate) {
    const start = new Date(String(startDate)).getTime();
    if (!isNaN(start)) {
      reports = reports.filter((r) => new Date(r.reportedAt).getTime() >= start);
    }
  }
  if (endDate) {
    const end = new Date(String(endDate)).getTime();
    if (!isNaN(end)) {
      reports = reports.filter((r) => new Date(r.reportedAt).getTime() <= end);
    }
  }
  if (unverifiedOnly === 'true' || unverifiedOnly === '1') {
    reports = reports.filter((r) => r.status === 'submitted' || r.status === 'identified');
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

  const isStaff = !!req.user && (STAFF_ROLES as readonly string[]).includes(req.user.role);
  res.json({
    success: true,
    data: {
      ...report,
      reporterPhone: isStaff ? report.reporterPhone : maskPhone(report.reporterPhone),
      cluster,
      source,
    },
  });
});

// POST submit a citizen report (triggers ST_DWithin clustering & risk score)
router.post('/', reportLimiter, (req: Request, res: Response) => {
  const parseResult = CitizenReportSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ success: false, errors: parseResult.error.format() });
    return;
  }

  const { report, cluster, isNewCluster, isPotentialDuplicate } = db.createCitizenReport(parseResult.data);

  res.status(201).json({
    success: true,
    message: isNewCluster
      ? 'Report registered and new incident cluster initialized.'
      : 'Report registered and clustered with nearby active complaints via PostGIS ST_DWithin.',
    data: {
      report,
      cluster,
      isNewCluster,
      isPotentialDuplicate: !!isPotentialDuplicate,
    },
  });
});

// POST batch offline sync (offline-first simulation)
router.post('/sync-offline', reportLimiter, (req: Request, res: Response) => {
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

