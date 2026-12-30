import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { upsertUserByFirebase } from '../db/queries.ts';
import type { UserRole } from '../utils/format.ts';

export interface DbUserRecord {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUserRecord;
}

function isConfiguredAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const envList = (process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const bootstrapAdmins = new Set<string>(['kianrexelf@gmail.com', ...envList]);
  return bootstrapAdmins.has(normalized);
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'برای دسترسی به این بخش وارد حساب کاربری شوید.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'توکن احراز هویت نامعتبر است.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;

    const email = decoded.email ?? '';
    const fullName = typeof decoded.name === 'string' ? decoded.name : '';
    const promoteAdmin = isConfiguredAdminEmail(email);

    const dbUser = await upsertUserByFirebase(decoded.uid, email, fullName, promoteAdmin);
    if (!dbUser.isActive) {
      res.status(403).json({ error: 'حساب کاربری شما غیرفعال شده است.' });
      return;
    }

    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'احراز هویت ناموفق بود. لطفاً مجدداً وارد شوید.' });
  }
};

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'احراز هویت انجام نشده است.' });
      return;
    }
    if (!allowedRoles.includes(req.dbUser.role)) {
      res.status(403).json({ error: 'شما مجوز دسترسی به این بخش را ندارید.' });
      return;
    }
    next();
  };
};
