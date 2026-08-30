import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../types/auth';
import { authenticateCredentials, hashPassword, signToken } from '../services/auth.service';
import { User } from '../models/User';
import { env } from '../config/env';
import { AppError } from '../utils/http';

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128)
});
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(128) });

function setSessionCookie(res: Response, token: string) {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export async function register(req: AuthenticatedRequest, res: Response) {
  const data = registerSchema.parse(req.body);
  const email = data.email.toLowerCase();
  const exists = await User.exists({ email });
  if (exists) throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
  const user = await User.create({ name: data.name, email, passwordHash: await hashPassword(data.password), role: 'customer' });
  setSessionCookie(res, signToken(user));
  res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

export async function login(req: AuthenticatedRequest, res: Response) {
  const data = loginSchema.parse(req.body);
  const user = await authenticateCredentials(data.email.toLowerCase(), data.password);
  setSessionCookie(res, signToken(user));
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

export async function logout(_req: AuthenticatedRequest, res: Response) {
  res.clearCookie(env.COOKIE_NAME, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/' });
  res.status(204).send();
}

export async function me(req: AuthenticatedRequest, res: Response) {
  if (!req.user) throw new AppError(401, 'Authentication required');
  res.json({ user: req.user });
}
