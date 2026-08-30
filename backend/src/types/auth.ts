import type { Request } from 'express';

export type Role = 'customer' | 'agent' | 'admin';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export type AuthenticatedRequest = Request & { user?: AuthUser };
