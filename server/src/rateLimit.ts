import rateLimit from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;
const limitFromEnv = (name: string, fallback: number) => {
  const value = parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const loginLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: limitFromEnv('LOGIN_RATE_LIMIT', 20),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' },
});

export const reportLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: limitFromEnv('REPORT_RATE_LIMIT', 60),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many reports from this network. Please wait a few minutes and try again.' },
});
