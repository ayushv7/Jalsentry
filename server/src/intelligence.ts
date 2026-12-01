import {
  IncidentCluster,
  FieldWorker,
  IssueCategory,
  VulnerableTag,
  WorkerSkill,
  WorkerRecommendation,
  SeverityFactorBreakdown,
  EquipmentResource,
  OperationalEscalation,
  ClusterStatus,
} from './types';
import { haversineDistanceMeters } from './geo';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PRIORITY 3.A: TRANSPARENT & CONFIGURABLE INCIDENT SEVERITY CALCULATION
 * ─────────────────────────────────────────────────────────────────────────────
 * Computes an explainable, multi-factor priority score (0 - 100) based on:
 * - Affected population scale (25%)
 * - Biochemical and water-quality risk (30%)
 * - Vulnerable institution exposure (20%)
 * - Cluster report velocity (15%)
 * - Verification & evidence confidence (10%)
 */
export function calculateDetailedIncidentSeverity(params: {
  issues: IssueCategory[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  vulnerableFacility: VulnerableTag;
  reportsCount: number;
  populationServed?: number;
  hasPhotoEvidence?: boolean;
  hasVoiceMemo?: boolean;
  hoursElapsed?: number;
}): {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  slaHours: number;
  factors: SeverityFactorBreakdown;
} {
  // Factor 1: Population Affected (Max 25 pts)
  const pop = params.populationServed || 500;
  let popScore = 10;
  if (pop >= 2500) popScore = 25;
  else if (pop >= 1000) popScore = 20;
  else if (pop >= 500) popScore = 15;
  else popScore = 10;

  // Factor 2: Water Quality & Clinical Biohazard Risk (Max 30 pts)
  let wqScore = 0;
  if (params.issues.includes('health_symptoms')) wqScore += 25; // Reported acute diarrhea/illness
  if (params.issues.includes('pipe_leakage_sewage')) wqScore += 20; // Cross-contamination with sewer
  if (params.issues.includes('foul_odour')) wqScore += 12;
  if (params.issues.includes('chemical_taste')) wqScore += 12;
  if (params.issues.includes('discoloration_turbid')) wqScore += 8;
  if (params.issues.includes('pump_breakdown')) wqScore += 8;
  const waterQualityRiskScore = Math.min(wqScore, 30);

  // Factor 3: Vulnerable Demographic Exposure (Max 20 pts)
  let vulnScore = 0;
  if (params.vulnerableFacility === 'primary_health_center') vulnScore = 20;
  else if (params.vulnerableFacility === 'anganwadi') vulnScore = 18;
  else if (params.vulnerableFacility === 'school') vulnScore = 16;
  else if (params.vulnerableFacility === 'residential_cluster') vulnScore = 10;
  else vulnScore = 4;
  const vulnerableDemographicScore = vulnScore;

  // Factor 4: Clustered Velocity & Density (Max 15 pts)
  // Corroborated citizen reports within 150m radius
  const velocityScore = Math.min(Math.max((params.reportsCount - 1) * 4, 3), 15);

  // Factor 5: Evidence Confidence & Verification (Max 10 pts)
  let evidenceScore = 4; // Unverified text only
  let dataStatus: 'confirmed' | 'estimated' | 'unverified' = 'unverified';

  if (params.hasPhotoEvidence && params.hasVoiceMemo) {
    evidenceScore = 10;
    dataStatus = 'confirmed';
  } else if (params.hasPhotoEvidence || params.hasVoiceMemo) {
    evidenceScore = 8;
    dataStatus = 'confirmed';
  } else if (params.reportsCount >= 2) {
    evidenceScore = 6;
    dataStatus = 'estimated';
  }

  // Combined score (0 - 100)
  const rawScore =
    popScore + waterQualityRiskScore + vulnerableDemographicScore + velocityScore + evidenceScore;
  const finalScore = Math.min(Math.max(rawScore, 10), 100);

  // SLA Determination
  let level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let slaHours = 72;

  if (finalScore >= 80) {
    level = 'CRITICAL';
    slaHours = 18; // 18 Hours emergency response for acute waterborne hazard
  } else if (finalScore >= 60) {
    level = 'HIGH';
    slaHours = 24;
  } else if (finalScore >= 40) {
    level = 'MEDIUM';
    slaHours = 48;
  } else {
    level = 'LOW';
    slaHours = 72;
  }

  const explanation = `${level} Priority (Score: ${finalScore}/100) — Pop Served (${popScore}/25), Water Contamination (${waterQualityRiskScore}/30), Vulnerable Vicinity (${vulnerableDemographicScore}/20), Clustered Velocity (${velocityScore}/15), Evidence Status: ${dataStatus.toUpperCase()} (${evidenceScore}/10).`;

  return {
    score: finalScore,
    level,
    slaHours,
    factors: {
      populationAffectedScore: popScore,
      waterQualityRiskScore,
      clusterVelocityScore: velocityScore,
      vulnerableDemographicScore,
      evidenceConfidenceScore: evidenceScore,
      dataStatus,
      finalScore,
      explanation,
    },
  };
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PRIORITY 3.C: INTELLIGENT & EXPLAINABLE WORKER ASSIGNMENT ENGINE
 * ─────────────────────────────────────────────────────────────────────────────
 * Recommends best-suited field personnel based on:
 * - Proximity & Travel Distance (Haversine from base coordinates)
 * - Required Domain Skills (FTK testing, chlorination, pipeline welding)
 * - Current Active Workload
 * - Worker Availability
 */
export function recommendWorkersForIncident(
  cluster: IncidentCluster,
  workers: FieldWorker[]
): WorkerRecommendation[] {
  // Determine required skill from incident issues
  const requiredSkills: WorkerSkill[] = [];
  if (
    cluster.issuesSummary.includes('health_symptoms') ||
    cluster.issuesSummary.includes('foul_odour') ||
    cluster.issuesSummary.includes('chemical_taste')
  ) {
    requiredSkills.push('ftk_testing');
    requiredSkills.push('chlorination');
  }
  if (cluster.issuesSummary.includes('pipe_leakage_sewage')) {
    requiredSkills.push('pipeline_repair');
  }
  if (cluster.issuesSummary.includes('pump_breakdown')) {
    requiredSkills.push('pump_replacement');
  }
  if (requiredSkills.length === 0) {
    requiredSkills.push('ftk_testing');
  }

  const recommendations: WorkerRecommendation[] = workers.map((worker) => {
    // 1. Distance Calculation (Km)
    const distMeters = haversineDistanceMeters(
      cluster.center.latitude,
      cluster.center.longitude,
      worker.location.latitude,
      worker.location.longitude
    );
    const distanceKm = Math.round((distMeters / 1000) * 10) / 10;

    // 2. Proximity Score (Max 35 pts)
    // Decreases as distance grows beyond 10 km
    const proximityScore = Math.max(0, Math.round(35 - distanceKm * 2.5));

    // 3. Skill Match Score (Max 40 pts)
    const workerSkills = worker.skills || ['ftk_testing'];
    const matchedSkills = requiredSkills.filter((s) => workerSkills.includes(s));
    const skillRatio = requiredSkills.length > 0 ? matchedSkills.length / requiredSkills.length : 1;
    const skillScore = Math.round(skillRatio * 40);

    // 4. Workload & Availability Score (Max 25 pts)
    let workloadScore = 25;
    if (worker.status === 'off_duty') {
      workloadScore = 0;
    } else if (worker.activeTasksCount === 0) {
      workloadScore = 25;
    } else if (worker.activeTasksCount === 1) {
      workloadScore = 15;
    } else {
      workloadScore = 5;
    }

    const totalMatchScore = Math.min(proximityScore + skillScore + workloadScore, 100);

    // Explanations for transparency
    const reasons: string[] = [];
    if (skillRatio === 1) {
      reasons.push(`Certified in all required capabilities (${matchedSkills.join(', ')})`);
    } else if (matchedSkills.length > 0) {
      reasons.push(`Matches primary skill: ${matchedSkills.join(', ')}`);
    } else {
      reasons.push('General field maintenance technician');
    }

    if (distanceKm <= 5) {
      reasons.push(`Nearby location (${distanceKm} km from asset)`);
    } else {
      reasons.push(`Transit distance: ${distanceKm} km`);
    }

    if (worker.activeTasksCount === 0) {
      reasons.push('Currently 100% available (0 active tasks)');
    } else {
      reasons.push(`Currently handling ${worker.activeTasksCount} active task`);
    }

    return {
      workerId: worker.id,
      workerName: worker.name,
      matchScore: totalMatchScore,
      distanceKm,
      skillsMatched: matchedSkills,
      reasons,
      workload: worker.activeTasksCount,
      isAvailable: worker.status !== 'off_duty',
    };
  });

  // Sort by highest match score first
  return recommendations.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PRIORITY 3.E: TASK LIFECYCLE STATE MACHINE VALIDATION
 * ─────────────────────────────────────────────────────────────────────────────
 * Enforces valid state transitions:
 * pending -> assigned -> acknowledged -> in_progress -> repaired -> verified_closed
 */
const VALID_TRANSITIONS: Record<ClusterStatus, ClusterStatus[]> = {
  pending: ['assigned', 'cancelled'],
  active: ['assigned', 'cancelled'],
  assigned: ['acknowledged', 'in_progress', 'cancelled'],
  acknowledged: ['in_progress', 'cancelled'],
  in_progress: ['repaired', 'cancelled'],
  repaired: ['verified_closed', 'in_progress'], // can reopen if authority rejects potability
  verified_closed: [], // Terminal state
  cancelled: [], // Terminal state
};

export function canTransitionCluster(current: ClusterStatus, next: ClusterStatus): boolean {
  if (current === next) return true;
  const allowed = VALID_TRANSITIONS[current] || [];
  return allowed.includes(next);
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PRIORITY 3.F: OPERATIONAL ESCALATION ENGINE
 * ─────────────────────────────────────────────────────────────────────────────
 * Scans active clusters and detects overdue SLA, unacknowledged dispatches,
 * or critical threshold breaches.
 */
export function checkClusterEscalations(clusters: IncidentCluster[]): OperationalEscalation[] {
  const escalations: OperationalEscalation[] = [];
  const now = Date.now();

  clusters.forEach((cluster) => {
    if (cluster.status === 'verified_closed' || cluster.status === 'cancelled') return;

    const deadlineTime = new Date(cluster.slaDeadline).getTime();
    const remainingMs = deadlineTime - now;
    const remainingHours = remainingMs / (1000 * 3600);

    // Rule 1: SLA Overdue
    if (remainingMs < 0) {
      escalations.push({
        id: `ESC-OVD-${cluster.id}`,
        clusterId: cluster.id,
        type: 'sla_overdue',
        severity: 'CRITICAL',
        message: `Task ${cluster.id} at ${cluster.sourceName} is overdue by ${Math.abs(Math.round(remainingHours))} hours. Immediate district intervention required.`,
        triggerTime: new Date().toISOString(),
        resolved: false,
      });
      return;
    }

    // Rule 2: Unacknowledged assignment after 2 hours
    if (cluster.status === 'assigned' && cluster.timestamps?.assignmentTime) {
      const assignedTime = new Date(cluster.timestamps.assignmentTime).getTime();
      const delayHours = (now - assignedTime) / (1000 * 3600);
      if (delayHours >= 2) {
        escalations.push({
          id: `ESC-UNACK-${cluster.id}`,
          clusterId: cluster.id,
          type: 'unacknowledged_assignment',
          severity: 'WARNING',
          message: `Worker ${cluster.assignedWorkerName || cluster.assignedWorkerId} has not acknowledged assignment for ${cluster.id} after ${Math.round(delayHours)}h.`,
          triggerTime: new Date().toISOString(),
          resolved: false,
        });
      }
    }

    // Rule 3: Approaching deadline (< 4 hours remaining on CRITICAL task)
    if (remainingHours <= 4 && cluster.riskLevel === 'CRITICAL' && cluster.status !== 'repaired') {
      escalations.push({
        id: `ESC-DEADLINE-${cluster.id}`,
        clusterId: cluster.id,
        type: 'approaching_deadline',
        severity: 'WARNING',
        message: `Critical Task ${cluster.id} has only ${Math.max(0, Math.round(remainingHours * 10) / 10)}h remaining before SLA breach.`,
        triggerTime: new Date().toISOString(),
        resolved: false,
      });
    }
  });

  return escalations;
}

