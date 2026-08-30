import type { Response } from 'express';
import { User } from '../models/User';
import type { AuthenticatedRequest } from '../types/auth';
import { AppError } from '../utils/http';

export async function agents(_req: AuthenticatedRequest, res: Response) {
  const users = await User.find({ role: 'agent', isActive: true }).select('name email department').sort({ name: 1 });
  res.json({ agents: users });
}
