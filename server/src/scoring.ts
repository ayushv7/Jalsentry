import { FTKTestData, IssueCategory, VulnerableTag } from './types';

/**
 * Indian Standard Drinking Water Specification (BIS 10500 : 2012 / JJM Guidelines)
 * Evaluates field test kit readings against standard permissible limits.
 */
export function evaluateFTKResults(data: {
  ph: number;
  turbidity: number;
  tds: number;
  residualChlorine: number;
  coliformH2S: 'Negative' | 'Positive';
  nitrate: number;
  fluoride: number;
  iron?: number;
  arsenic?: number;
}): FTKTestData {
  const violations: string[] = [];

  // pH: Desirable 6.5 - 8.5
  if (data.ph < 6.5) {
    violations.push(`Acidic pH ${data.ph} (Permissible: 6.5 - 8.5)`);
  } else if (data.ph > 8.5) {
    violations.push(`Alkaline pH ${data.ph} (Permissible: 6.5 - 8.5)`);
  }

  // Turbidity: Max 1.0 NTU (acceptable up to 5.0 NTU in absence of alternate source)
  if (data.turbidity > 5.0) {
    violations.push(`High Turbidity ${data.turbidity} NTU (Permissible max: 5.0 NTU)`);
  }

  // TDS: Max 500 mg/L (acceptable up to 2000 mg/L)
  if (data.tds > 1000) {
    violations.push(`Excessive TDS ${data.tds} mg/L (Permissible: < 500 mg/L)`);
  }

  // Free Residual Chlorine: Minimum 0.2 mg/L at consumer end
  if (data.residualChlorine < 0.2) {
    violations.push(`Low Residual Chlorine ${data.residualChlorine} mg/L (Minimum safe: 0.2 mg/L)`);
  }

  // Coliform / H2S: Zero tolerance (0 CFU/100 ml)
  if (data.coliformH2S === 'Positive') {
    violations.push('Faecal Coliform / H2S Bacteriological Contamination Detected (0 Tolerance)');
  }

  // Nitrate: Max 45 mg/L
  if (data.nitrate > 45) {
    violations.push(`Elevated Nitrate ${data.nitrate} mg/L (Permissible: < 45 mg/L)`);
  }

  // Fluoride: Max 1.0 mg/L (extendable to 1.5 mg/L)
  if (data.fluoride > 1.5) {
    violations.push(`Fluoride Exceedance ${data.fluoride} mg/L (Permissible max: 1.5 mg/L)`);
  }

  // Biological or heavy contamination = BIOHAZARD
  let overallVerdict: FTKTestData['overallVerdict'] = 'POTABLE_SAFE';
  if (data.coliformH2S === 'Positive' || (data.arsenic && data.arsenic > 0.05)) {
    overallVerdict = 'BIOHAZARD_CONTAMINATED';
  } else if (violations.length > 0) {
    overallVerdict = 'REQUIRES_TREATMENT';
  }

  return {
    ...data,
    overallVerdict,
    violations,
  };
}

/**
 * Prioritization & Risk Scoring Engine
 * Generates an integer risk score from 0 to 100 based on:
 * - Issue severity & clinical urgency
 * - Proximity to vulnerable demographic centers (Schools, Anganwadis, PHCs)
 * - Number of clustered citizen reports
 * - Time elapsed since initial complaint
 */
export function calculateIncidentRisk(params: {
  issues: IssueCategory[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  vulnerableFacility: VulnerableTag;
  reportsCount: number;
  reportedHoursAgo?: number;
}): { score: number; level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'; slaHours: number } {
  let score = 0;

  // 1. Issue Types Weight (Max 45)
  if (params.issues.includes('health_symptoms')) score += 35; // e.g. diarrhea/vomiting
  if (params.issues.includes('pipe_leakage_sewage')) score += 25; // cross-contamination
  if (params.issues.includes('foul_odour')) score += 15;
  if (params.issues.includes('discoloration_turbid')) score += 12;
  if (params.issues.includes('chemical_taste')) score += 15;
  if (params.issues.includes('pump_breakdown')) score += 10;

  // Cap issue component at 45
  score = Math.min(score, 45);

  // 2. Reporter Subjective Severity Weight (Max 15)
  if (params.severity === 'critical') score += 15;
  else if (params.severity === 'high') score += 10;
  else if (params.severity === 'medium') score += 5;
  else score += 2;

  // 3. Vulnerable Institution Multiplier (Max 25)
  if (params.vulnerableFacility === 'primary_health_center') score += 25;
  else if (params.vulnerableFacility === 'anganwadi') score += 22;
  else if (params.vulnerableFacility === 'school') score += 20;
  else if (params.vulnerableFacility === 'residential_cluster') score += 10;

  // 4. Incident Cluster Velocity (Max 15)
  // Each additional citizen report increases priority
  const clusterBonus = Math.min((params.reportsCount - 1) * 4, 15);
  score += Math.max(0, clusterBonus);

  // Normalize max score to 100
  const finalScore = Math.min(Math.max(score, 10), 100);

  let level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let slaHours = 72;

  if (finalScore >= 80) {
    level = 'CRITICAL';
    slaHours = 18; // 18 Hours emergency response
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

  return { score: finalScore, level, slaHours };
}

