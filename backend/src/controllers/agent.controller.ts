import type { Response } from 'express';
import { User } from '../models/User';
import type { AuthenticatedRequest } from '../types/auth';

export async function agents(_req: AuthenticatedRequest, res: Response) {
  const users = await User.find({ role: 'agent' })
    .select('name email department isActive role')
    .sort({ name: 1 });

  res.json({
    agents: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      department: u.department,
      role: u.role,
      isActive: u.isActive,
    })),
  });
}