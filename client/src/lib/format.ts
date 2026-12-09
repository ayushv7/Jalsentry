type Lang = 'en' | 'hi';

const UNITS: Record<Lang, { min: string; h: string; day: string; days: string }> = {
  en: { min: 'min', h: 'h', day: 'day', days: 'days' },
  hi: { min: 'मिनट', h: 'घंटे', day: 'दिन', days: 'दिन' },
};

export function formatDuration(hours: number, lang: Lang = 'en'): string {
  const u = UNITS[lang];
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.max(1, Math.round(abs * 60))} ${u.min}`;
  if (abs < 48) return `${Math.round(abs)} ${u.h}`;
  const days = Math.round(abs / 24);
  return `${days} ${days === 1 ? u.day : u.days}`;
}

export function slaRemaining(deadlineIso: string, now: number = Date.now()): { hours: number; overdue: boolean } {
  const hours = (new Date(deadlineIso).getTime() - now) / 3_600_000;
  return { hours, overdue: hours < 0 };
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
