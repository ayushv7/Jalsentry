import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { AuthUser, UserRole } from './types';

function resolveAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET must be set when NODE_ENV=production. Refusing to start with a default signing key.');
  }
  return 'jalsentry-local-development-only-signing-key';
}

const AUTH_SECRET = resolveAuthSecret();

export interface UserAccount extends AuthUser {
  passwordHash: string;
}

// Password hashing using Node.js crypto scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const [salt, key] = combinedHash.split(':');
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

// Cryptographically signed HMAC-SHA256 Token
export function generateToken(user: AuthUser, expiresInHours = 24): string {
  const payload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    workerId: user.workerId,
    exp: Math.floor(Date.now() / 1000) + expiresInHours * 3600,
  };

  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;

    const expectedSig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    const given = Buffer.from(signature);
    const expected = Buffer.from(expectedSig);
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null; // Expired
    }

    return {
      id: payload.sub,
      username: payload.username,
      name: payload.name,
      role: payload.role,
      workerId: payload.workerId,
    };
  } catch {
    return null;
  }
}

// Pre-seeded Users with distinct operational roles
export const SEED_USERS: UserAccount[] = [
  {
    id: 'USR-ADMIN-01',
    username: 'admin@jalsentry.gov.in',
    name: 'Er. Rajesh Sharma',
    role: 'admin',
    phone: '+91 94140 99887',
    panchayat: 'District Water Authority, Bagru',
    passwordHash: hashPassword('admin123'),
  },
  {
    id: 'USR-INSP-01',
    username: 'inspector@jalsentry.gov.in',
    name: 'Sunita Meena',
    role: 'field_inspector',
    phone: '+91 94140 12345',
    panchayat: 'Bagru Rural & Sanganer',
    workerId: 'FW-102',
    passwordHash: hashPassword('inspector123'),
  },
  {
    id: 'USR-WORK-01',
    username: 'worker@jalsentry.gov.in',
    name: 'Ramesh Kumar',
    role: 'field_worker',
    phone: '+91 98765 43210',
    panchayat: 'Khera Kalan & Alipur Block',
    workerId: 'FW-101',
    passwordHash: hashPassword('worker123'),
  },
  {
    id: 'USR-CIT-01',
    username: 'citizen@jalsentry.gov.in',
    name: 'Prakash Sharma',
    role: 'citizen',
    phone: '+91 99887 76655',
    panchayat: 'Bagru Rural',
    passwordHash: hashPassword('citizen123'),
  },
];

// Express request typing augmentation
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Authentication Middleware
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (token) {
    const user = verifyToken(token);
    if (user) {
      req.user = user;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please provide a valid Bearer token.',
    });
  }
  next();
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access forbidden for role '${req.user.role}'. Required: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
}


// Field actions on a work order: only the assigned worker or an admin may act on it.
export function canActOnWorkOrder(user: AuthUser, assignedWorkerId?: string): boolean {
  if (user.role === 'admin') return true;
  return !!user.workerId && user.workerId === assignedWorkerId;
}
