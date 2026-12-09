import { describe, expect, it } from 'vitest';
import { calculateDetailedIncidentSeverity, canTransitionCluster, checkClusterEscalations } from '../src/intelligence';
import { formatHours } from '../src/format';
import type { ClusterStatus, IncidentCluster, IssueCategory, VulnerableTag } from '../src/types';

const expectedBand = (score: number) =>
  score >= 80 ? ['CRITICAL', 18] : score >= 60 ? ['HIGH', 24] : score >= 40 ? ['MEDIUM', 48] : ['LOW', 72];

describe('calculateDetailedIncidentSeverity', () => {
  const issueSets: IssueCategory[][] = [[], ['pump_breakdown'], ['foul_odour'], ['pipe_leakage_sewage'], ['health_symptoms'], ['health_symptoms', 'pipe_leakage_sewage']];
  const facilities: VulnerableTag[] = ['none', 'residential_cluster', 'school', 'anganwadi', 'primary_health_center'];
  const results: { score: number; level: string; slaHours: number }[] = [];
  for (const issues of issueSets)
    for (const vulnerableFacility of facilities)
      for (const populationServed of [300, 500, 1000, 2500])
        for (const reportsCount of [1, 2, 3, 4, 5])
          for (const hasPhotoEvidence of [false, true])
            for (const hasVoiceMemo of [false, true])
              results.push(
                calculateDetailedIncidentSeverity({ issues, severity: 'high', vulnerableFacility, populationServed, reportsCount, hasPhotoEvidence, hasVoiceMemo })
              );

  it('maps every score to the right level and SLA', () => {
    for (const r of results) {
      expect([r.level, r.slaHours]).toEqual(expectedBand(r.score));
    }
  });

  it.each([
    [80, 'CRITICAL', 18],
    [79, 'HIGH', 24],
    [60, 'HIGH', 24],
    [59, 'MEDIUM', 48],
    [40, 'MEDIUM', 48],
    [39, 'LOW', 72],
  ])('score %i is %s with a %i h SLA', (score, level, sla) => {
    const match = results.find((r) => r.score === score);
    expect(match, `no parameter combination produced score ${score}`).toBeDefined();
    expect(match!.level).toBe(level);
    expect(match!.slaHours).toBe(sla);
  });

  it('keeps the score within 10..100', () => {
    for (const r of results) {
      expect(r.score).toBeGreaterThanOrEqual(10);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });
});

describe('work-order state machine', () => {
  const lifecycle: ClusterStatus[] = ['pending', 'assigned', 'acknowledged', 'in_progress', 'repaired', 'verified_closed'];

  it('allows the full lifecycle in order', () => {
    for (let i = 0; i < lifecycle.length - 1; i++) {
      expect(canTransitionCluster(lifecycle[i], lifecycle[i + 1])).toBe(true);
    }
  });

  it.each([
    ['pending', 'repaired'],
    ['pending', 'verified_closed'],
    ['assigned', 'repaired'],
    ['assigned', 'verified_closed'],
    ['acknowledged', 'repaired'],
    ['in_progress', 'verified_closed'],
    ['verified_closed', 'in_progress'],
    ['verified_closed', 'assigned'],
    ['cancelled', 'assigned'],
  ] as [ClusterStatus, ClusterStatus][])('rejects %s -> %s', (from, to) => {
    expect(canTransitionCluster(from, to)).toBe(false);
  });

  it('allows an authority to reopen a repaired order', () => {
    expect(canTransitionCluster('repaired', 'in_progress')).toBe(true);
  });
});

describe('escalations', () => {
  const base = {
    id: 'CLUST-T',
    sourceId: 'JS-T',
    sourceName: 'Test tap',
    center: { latitude: 0, longitude: 0 },
    reportsCount: 1,
    reportIds: [],
    issuesSummary: [],
    riskScore: 85,
    riskLevel: 'CRITICAL',
    vulnerablePopulationTag: 'none',
    slaHours: 18,
    createdAt: new Date().toISOString(),
    auditTrail: [],
  } as unknown as IncidentCluster;

  it('reports overdue SLAs in days, not raw hours', () => {
    const cluster = { ...base, status: 'in_progress', slaDeadline: new Date(Date.now() - 72 * 3_600_000).toISOString() } as IncidentCluster;
    const [esc] = checkClusterEscalations([cluster]);
    expect(esc.type).toBe('sla_overdue');
    expect(esc.message).toContain('3 days overdue');
  });

  it('ignores closed incidents', () => {
    const cluster = { ...base, status: 'verified_closed', slaDeadline: new Date(0).toISOString() } as IncidentCluster;
    expect(checkClusterEscalations([cluster])).toEqual([]);
  });

  it('formats durations for people', () => {
    expect(formatHours(0.5)).toBe('30 min');
    expect(formatHours(5.2)).toBe('5 h');
    expect(formatHours(-72)).toBe('3 days');
    expect(formatHours(24 * 1.2)).toBe('29 h');
  });
});
