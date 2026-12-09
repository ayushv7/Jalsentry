// Human-readable durations for operator-facing messages ("3 days", "5 h", "40 min").
export function formatHours(hours: number): string {
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.max(1, Math.round(abs * 60))} min`;
  if (abs < 48) return `${Math.round(abs)} h`;
  const days = Math.round(abs / 24);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

// Seed data was authored against this instant. Shifting every seed timestamp by
// (now - SEED_REFERENCE) keeps the demo's relative timeline but anchors it to "now".
const SEED_REFERENCE = Date.parse('2026-11-10T20:00:00Z');
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function shiftSeedTimes<T>(seed: T, now: number = Date.now()): T {
  const offset = now - SEED_REFERENCE;
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') {
      if (ISO_DATETIME.test(value)) return new Date(Date.parse(value) + offset).toISOString();
      if (ISO_DATE.test(value)) return new Date(Date.parse(`${value}T12:00:00Z`) + offset).toISOString().slice(0, 10);
      return value;
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
    }
    return value;
  };
  return walk(seed) as T;
}
