import { describe, expect, it } from 'vitest';
import { calculateIncidentRisk, evaluateFTKResults } from '../src/scoring';

const SAFE = { ph: 7.2, turbidity: 1, tds: 300, residualChlorine: 0.5, coliformH2S: 'Negative' as const, nitrate: 10, fluoride: 0.5 };
const evaluate = (overrides: Partial<typeof SAFE> & { arsenic?: number }) => evaluateFTKResults({ ...SAFE, ...overrides });

describe('evaluateFTKResults (BIS 10500:2012)', () => {
  it('passes a sample inside every limit', () => {
    const result = evaluate({});
    expect(result.overallVerdict).toBe('POTABLE_SAFE');
    expect(result.violations).toEqual([]);
  });

  it.each([
    ['pH lower edge 6.5', { ph: 6.5 }],
    ['pH upper edge 8.5', { ph: 8.5 }],
    ['turbidity 5.0 NTU', { turbidity: 5.0 }],
    ['residual chlorine 0.2 mg/L', { residualChlorine: 0.2 }],
    ['TDS 1000 mg/L', { tds: 1000 }],
    ['nitrate 45 mg/L', { nitrate: 45 }],
    ['fluoride 1.5 mg/L', { fluoride: 1.5 }],
  ])('accepts the boundary value: %s', (_label, overrides) => {
    expect(evaluate(overrides).violations).toEqual([]);
  });

  it.each([
    ['pH 6.4', { ph: 6.4 }, /Acidic pH/],
    ['pH 8.6', { ph: 8.6 }, /Alkaline pH/],
    ['turbidity 5.1', { turbidity: 5.1 }, /Turbidity/],
    ['chlorine 0.19', { residualChlorine: 0.19 }, /Residual Chlorine/],
    ['TDS 1001', { tds: 1001 }, /TDS/],
    ['nitrate 45.1', { nitrate: 45.1 }, /Nitrate/],
    ['fluoride 1.6', { fluoride: 1.6 }, /Fluoride/],
  ])('flags a value past the limit: %s', (_label, overrides, pattern) => {
    const result = evaluate(overrides);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0]).toMatch(pattern);
    expect(result.overallVerdict).toBe('REQUIRES_TREATMENT');
  });

  it('treats a positive coliform / H2S test as BIOHAZARD', () => {
    const result = evaluate({ coliformH2S: 'Positive' });
    expect(result.overallVerdict).toBe('BIOHAZARD_CONTAMINATED');
    expect(result.violations.some((v) => /Coliform/.test(v))).toBe(true);
  });

  it('treats arsenic above 0.05 mg/L as BIOHAZARD', () => {
    expect(evaluate({ arsenic: 0.06 }).overallVerdict).toBe('BIOHAZARD_CONTAMINATED');
    expect(evaluate({ arsenic: 0.05 }).overallVerdict).toBe('POTABLE_SAFE');
  });
});

describe('calculateIncidentRisk', () => {
  it('scores an acute illness cluster at a vulnerable facility as CRITICAL with an 18 h SLA', () => {
    const risk = calculateIncidentRisk({
      issues: ['health_symptoms', 'pipe_leakage_sewage'],
      severity: 'critical',
      vulnerableFacility: 'anganwadi',
      reportsCount: 3,
    });
    expect(risk.level).toBe('CRITICAL');
    expect(risk.slaHours).toBe(18);
  });

  it('never drops below 10 or exceeds 100', () => {
    const low = calculateIncidentRisk({ issues: [], severity: 'low', vulnerableFacility: 'none', reportsCount: 1 });
    expect(low.score).toBe(10);
    expect(low.level).toBe('LOW');
    expect(low.slaHours).toBe(72);
    const high = calculateIncidentRisk({
      issues: ['health_symptoms', 'pipe_leakage_sewage', 'foul_odour'],
      severity: 'critical',
      vulnerableFacility: 'primary_health_center',
      reportsCount: 10,
    });
    expect(high.score).toBe(100);
  });
});
