import type { Response } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import type { AuthenticatedRequest } from '../types/auth';
import { hashPassword } from '../services/auth.service';
import { AppError } from '../utils/http';

const createAgentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  department: z.string().trim().min(2).max(60),
});

export async function createAgent(req: AuthenticatedRequest, res: Response) {
  const data = createAgentSchema.parse(req.body);
  const email = data.email.toLowerCase();
  const exists = await User.exists({ email });
  if (exists) throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
  const agent = await User.create({
    name: data.name,
    email,
    passwordHash: await hashPassword(data.password),
    role: 'agent',
    department: data.department,
    isActive: true,
  });
  res.status(201).json({ agent: { id: agent.id, name: agent.name, email: agent.email, department: agent.department, role: agent.role, isActive: agent.isActive } });
}

export async function toggleAgent(req: AuthenticatedRequest, res: Response) {
  const id = z.string().min(1).parse(req.params.id);
  const agent = await User.findOne({ _id: id, role: 'agent' });
  if (!agent) throw new AppError(404, 'Agent not found', 'AGENT_NOT_FOUND');
  agent.isActive = !agent.isActive;
  await agent.save();
  res.json({ agent: { id: agent.id, name: agent.name, email: agent.email, department: agent.department, role: agent.role, isActive: agent.isActive } });
}
