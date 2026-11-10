import { Router, Request, Response } from 'express';
import { db } from '../db';

const router = Router();

// GET operational analytics & SLA overview
router.get('/analytics', (_req: Request, res: Response) => {
  const analytics = db.getAnalytics();
  res.json({ success: true, data: analytics });
});

// POST reset demo data
router.post('/reset-demo', (_req: Request, res: Response) => {
  db.reset();
  res.json({ success: true, message: 'Platform demo data successfully restored to initial state.' });
});

// GET export water quality CSV audit log
router.get('/export-csv', (_req: Request, res: Response) => {
  const sources = db.getSources();
  const clusters = db.getClusters();

  let csv = 'Source ID,Source Name,Type,Status,Gram Panchayat,District,State,Risk Score,Status,Last Tested Date,Compliance\n';

  for (const s of sources) {
    const cluster = clusters.find((c) => c.sourceId === s.id);
    const line = [
      `"${s.id}"`,
      `"${s.name}"`,
      `"${s.type}"`,
      `"${s.status}"`,
      `"${s.location.gramPanchayat}"`,
      `"${s.location.district}"`,
      `"${s.location.state}"`,
      `"${cluster ? cluster.riskScore : 'N/A'}"`,
      `"${cluster ? cluster.status : 'OK'}"`,
      `"${s.lastTestedDate || 'None'}"`,
      `"${s.lastFTKResult?.compliance || 'SAFE'}"`
    ].join(',');
    csv += line + '\n';
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="jalsentry_water_quality_audit.csv"');
  res.send(csv);
});

export default router;

