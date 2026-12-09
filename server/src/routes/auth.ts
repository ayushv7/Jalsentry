import { Router, Request, Response } from 'express';
import { db } from '../db';
import { verifyPassword, generateToken, requireAuth } from '../auth';
import { loginLimiter } from '../rateLimit';

const router = Router();

// POST /api/auth/login
router.post('/login', loginLimiter, (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      error: 'Username/Email and password are required.',
    });
  }

  const cleanUser = username.trim().toLowerCase();
  const user = db.getUsers().find(
    (u) => u.username.toLowerCase() === cleanUser || u.username.toLowerCase().startsWith(cleanUser)
  );

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials. Please check your username/email and password.',
    });
  }

  // If workerId is attached, fetch latest authoritative worker details
  let workerName = user.name;
  if (user.workerId) {
    const worker = db.getWorkerById(user.workerId);
    if (worker) {
      workerName = worker.name;
    }
  }

  const authUser = {
    id: user.id,
    username: user.username,
    name: workerName,
    role: user.role,
    phone: user.phone,
    panchayat: user.panchayat,
    workerId: user.workerId,
  };

  const token = generateToken(authUser, 24);

  return res.json({
    success: true,
    token,
    user: authUser,
  });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  // Check if worker name was updated
  if (user.workerId) {
    const worker = db.getWorkerById(user.workerId);
    if (worker) {
      user.name = worker.name;
    }
  }

  return res.json({
    success: true,
    user,
  });
});

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  return res.json({
    success: true,
    message: 'Session closed successfully.',
  });
});

export default router;

