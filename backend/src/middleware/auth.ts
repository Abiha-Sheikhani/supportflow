import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';
import type { AuthenticatedRequest, AuthUser, Role } from '../types/auth';
import { AppError } from '../utils/http';

export async function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[env.COOKIE_NAME];
    if (!token) throw new AppError(401, 'Authentication required', 'UNAUTHENTICATED');
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    const id = String(payload.sub || '');
    const user = await User.findById(id);
    if (!user || !user.isActive) throw new AppError(401, 'Account is not available', 'UNAUTHENTICATED');
    req.user = { id: user.id, email: user.email, name: user.name, role: user.role } satisfies AuthUser;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, 'Invalid or expired session', 'UNAUTHENTICATED'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new AppError(403, 'You do not have permission for this action', 'FORBIDDEN'));
    next();
  };
}
