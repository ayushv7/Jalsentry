import { Router, Request, Response } from 'express';
import { db } from '../db';
import { recommendWorkersForIncident, calculateDetailedIncidentSeverity } from '../intelligence';
import { requireAuth, requireRole } from '../auth';

const router = Router();

// GET explainable worker recommendations for an incident
router.get('/recommend-worker/:clusterId', (req: Request, res: Response) => {
  const { clusterId } = req.params;
  const cluster = db.getClusterById(clusterId);
  if (!cluster) {
    return res.status(404).json({ success: false, error: 'Incident cluster not found' });
  }

  const workers = db.getFieldWorkers();
  const recommendations = recommendWorkersForIncident(cluster, workers);

  res.json({
    success: true,
    clusterId,
    incidentIssues: cluster.issuesSummary,
    recommendations,
  });
});

// GET all equipment and operational resources
router.get('/resources', (req: Request, res: Response) => {
  const equipment = db.getEquipment();
  res.json({
    success: true,
    count: equipment.length,
    available: equipment.filter((e) => e.status === 'available').length,
    allocated: equipment.filter((e) => e.status === 'allocated').length,
    data: equipment,
  });
});

// POST allocate equipment
router.post('/resources/:id/allocate', requireAuth, requireRole(['admin', 'field_inspector']), (req: Request, res: Response) => {
  const { clusterId, workerId } = req.body;
  if (!clusterId) {
    return res.status(400).json({ success: false, error: 'clusterId is required' });
  }

  const result = db.allocateEquipment(req.params.id, clusterId, workerId);
  if (!result.item) {
    return res.status(404).json({ success: false, error: 'Equipment not found' });
  }

  if (result.conflict) {
    return res.status(409).json({
      success: false,
      error: `Equipment ${result.item.name} (${result.item.id}) is already allocated to cluster ${result.item.allocatedToClusterId}. Release first.`,
    });
  }

  res.json({
    success: true,
    message: `Equipment ${result.item.name} allocated to incident ${clusterId}.`,
    data: result.item,
  });
});

// POST release equipment back to depot
router.post('/resources/:id/release', requireAuth, (req: Request, res: Response) => {
  const updated = db.releaseEquipment(req.params.id);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Equipment not found' });
  }

  res.json({
    success: true,
    message: `Equipment ${updated.name} returned to depot as available.`,
    data: updated,
  });
});

// GET active operational escalations
router.get('/escalations', (req: Request, res: Response) => {
  const escalations = db.getEscalations();
  res.json({
    success: true,
    count: escalations.length,
    data: escalations,
  });
});

// POST ad-hoc transparent severity calculation preview
router.post('/calculate-severity', (req: Request, res: Response) => {
  const { issues, severity, vulnerableFacility, reportsCount, populationServed, hasPhotoEvidence, hasVoiceMemo } =
    req.body;

  const result = calculateDetailedIncidentSeverity({
    issues: issues || ['discoloration_turbid'],
    severity: severity || 'medium',
    vulnerableFacility: vulnerableFacility || 'none',
    reportsCount: reportsCount || 1,
    populationServed,
    hasPhotoEvidence,
    hasVoiceMemo,
  });

  res.json({ success: true, ...result });
});

export default router;
