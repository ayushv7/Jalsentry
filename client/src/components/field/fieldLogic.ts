import type { MessageKey } from '../../i18n';

export type ColiformResult = 'Positive' | 'Negative';
export type Verdict = 'POTABLE_SAFE' | 'REQUIRES_TREATMENT' | 'BIOHAZARD_CONTAMINATED';
export type RemedyType = 'shock_chlorination' | 'pipeline_repair' | 'pump_replacement' | 'valve_servicing' | 'source_isolation';

export interface FtkReadings {
  ph: number;
  turbidity: number;
  tds: number;
  chlorine: number;
  coliform: ColiformResult;
  nitrate: number;
  fluoride: number;
}

export interface Violation {
  key: MessageKey;
  vars: Record<string, number>;
}

export function evaluateFtk(r: FtkReadings): { violations: Violation[]; verdict: Verdict } {
  const violations: Violation[] = [];
  if (r.ph < 6.5 || r.ph > 8.5) violations.push({ key: 'field.flag.ph', vars: { value: r.ph } });
  if (r.turbidity > 5) violations.push({ key: 'field.flag.turbidity', vars: { value: r.turbidity } });
  if (r.chlorine < 0.2) violations.push({ key: 'field.flag.chlorine', vars: { value: r.chlorine } });
  if (r.coliform === 'Positive') violations.push({ key: 'field.flag.coliform', vars: {} });
  if (r.nitrate > 45) violations.push({ key: 'field.flag.nitrate', vars: { value: r.nitrate } });
  if (r.fluoride > 1.5) violations.push({ key: 'field.flag.fluoride', vars: { value: r.fluoride } });
  const verdict: Verdict =
    r.coliform === 'Positive' ? 'BIOHAZARD_CONTAMINATED' : violations.length > 0 ? 'REQUIRES_TREATMENT' : 'POTABLE_SAFE';
  return { violations, verdict };
}

export const REAGENT_COLORS = {
  phAcid: 'rgb(239 68 68)',
  phLowAcid: 'rgb(249 115 22)',
  phNeutral: 'rgb(16 185 129)',
  phAlkaline: 'rgb(6 182 212)',
  phHighAlkaline: 'rgb(147 51 234)',
  chlorineNone: 'rgb(235 238 245)',
  chlorineLow: 'rgb(234 179 8)',
  chlorineHigh: 'rgb(234 88 12)',
  coliformPositive: 'rgb(23 25 31)',
  coliformNegative: 'rgb(217 119 6)',
};

export function phColor(value: number): string {
  if (value < 6.0) return REAGENT_COLORS.phAcid;
  if (value < 6.5) return REAGENT_COLORS.phLowAcid;
  if (value <= 7.5) return REAGENT_COLORS.phNeutral;
  if (value <= 8.5) return REAGENT_COLORS.phAlkaline;
  return REAGENT_COLORS.phHighAlkaline;
}

export function chlorineColor(value: number): string {
  if (value < 0.1) return REAGENT_COLORS.chlorineNone;
  if (value <= 0.5) return REAGENT_COLORS.chlorineLow;
  return REAGENT_COLORS.chlorineHigh;
}

export function coliformColor(value: ColiformResult): string {
  return value === 'Positive' ? REAGENT_COLORS.coliformPositive : REAGENT_COLORS.coliformNegative;
}

export function bleachGramsFor(tankLiters: number): number {
  return Math.round(((tankLiters * 2.5) / 1000) * 4);
}

export const REMEDY_OPTIONS: { id: RemedyType; key: MessageKey }[] = [
  { id: 'shock_chlorination', key: 'field.remedy.shock_chlorination' },
  { id: 'pipeline_repair', key: 'field.remedy.pipeline_repair' },
  { id: 'pump_replacement', key: 'field.remedy.pump_replacement' },
  { id: 'valve_servicing', key: 'field.remedy.valve_servicing' },
  { id: 'source_isolation', key: 'field.remedy.source_isolation' },
];
