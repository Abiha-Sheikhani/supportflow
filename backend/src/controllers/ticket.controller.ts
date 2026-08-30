import type { Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Ticket, categories, priorities, statuses, type Category, type Priority } from '../models/Ticket';
import { Message } from '../models/Message';
import { User } from '../models/User';
import type { AuthenticatedRequest } from '../types/auth';
import { AppError } from '../utils/http';
import { generateTicketNumber } from '../utils/tickets';
import { triageTicket } from '../services/ai.service';
import type { Server } from 'socket.io';

const createSchema = z.object({
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(10).max(10000),
  category: z.enum(categories).optional()
});
const triageInputSchema = z.object({ category: z.enum(categories).optional() });
const updateSchema = z.object({
  category: z.enum(categories).optional(),
  priority: z.enum(priorities).optional(),
  status: z.enum(statuses).optional(),
  aiReviewed: z.boolean().optional(),
  aiCategory: z.enum(categories).optional(),
  aiPriority: z.enum(priorities).optional(),
  aiSummary: z.string().trim().max(500).optional(),
  assignedAgentId: z.string().optional()
}).refine((v) => Object.keys(v).length > 0, 'At least one field is required');
const messageSchema = z.object({ content: z.string().trim().min(1).max(5000) });
const resolveSchema = z.object({ resolutionNote: z.string().trim().min(5).max(3000) });

function oid(id: string) { return new mongoose.Types.ObjectId(id); }
async function getTicketForUser(rawTicketId: string | string[], req: AuthenticatedRequest) {
  const ticketId = Array.isArray(rawTicketId) ? rawTicketId[0] : rawTicketId;
  if (!ticketId || !mongoose.isValidObjectId(ticketId)) throw new AppError(400, 'Invalid ticket id', 'INVALID_ID');
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) throw new AppError(404, 'Ticket not found', 'TICKET_NOT_FOUND');
  const user = req.user!;
  const allowed = user.role === 'admin' || ticket.customerId.toString() === user.id || ticket.assignedAgentId?.toString() === user.id;
  if (!allowed) throw new AppError(403, 'You do not have access to this ticket', 'FORBIDDEN');
  return ticket;
}

export async function createTicket(req: AuthenticatedRequest, res: Response) {
  const data = createSchema.parse(req.body);
  const ticket = await Ticket.create({
    ticketNumber: await generateTicketNumber(), customerId: req.user!.id, subject: data.subject,
    description: data.description, category: data.category, priority: 'Medium', status: 'New'
  });
  try {
    const ai = await Promise.race([
      triageTicket(data),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI triage timeout')), 8000))
    ]);
    ticket.aiCategory = ai.category; ticket.aiPriority = ai.priority; ticket.aiSummary = ai.summary;
    ticket.aiProvider = `gemini:${process.env.GEMINI_MODEL ?? 'configured-model'}`;
    ticket.aiFailed = false;
    const assignedAgent = await User.findOne({ role: 'agent', isActive: true, department: ai.category }).sort({ createdAt: 1 });
    const fallbackAgent = assignedAgent || await User.findOne({ role: 'agent', isActive: true }).sort({ createdAt: 1 });
    if (fallbackAgent) {
      ticket.assignedAgentId = fallbackAgent._id;
      ticket.status = 'Assigned';
    }
    await ticket.save();
  } catch (error) {
    console.warn('AI triage failed; keeping ticket manual', error instanceof Error ? error.message : error);
    ticket.aiFailed = true;
    ticket.aiProvider = 'gemini';
    await ticket.save();
  }
  res.status(201).json({ ticket });
}

export async function listTickets(req: AuthenticatedRequest, res: Response) {
  const user = req.user!;
  const query: Record<string, unknown> = {};
  if (user.role === 'customer') query.customerId = user.id;
  else if (user.role === 'agent') query.assignedAgentId = user.id;

  if (typeof req.query.status === 'string' && statuses.includes(req.query.status as any)) query.status = req.query.status;
  if (typeof req.query.priority === 'string' && priorities.includes(req.query.priority as any)) query.priority = req.query.priority;
  if (typeof req.query.search === 'string' && req.query.search.trim()) query.$or = [
    { subject: { $regex: req.query.search.trim(), $options: 'i' } },
    { ticketNumber: { $regex: req.query.search.trim(), $options: 'i' } }
  ];

  const tickets = await Ticket.find(query).sort({ updatedAt: -1 }).populate('customerId', 'name email').populate('assignedAgentId', 'name email');
  res.json({ tickets });
}

export async function getTicket(req: AuthenticatedRequest, res: Response) {
  const ticket = await getTicketForUser(req.params.id, req);
  const [messages, populated] = await Promise.all([
    Message.find({ ticketId: ticket.id }).sort({ createdAt: 1 }).populate('senderId', 'name role'),
    Ticket.findById(ticket.id).populate('customerId', 'name email').populate('assignedAgentId', 'name email')
  ]);
  res.json({ ticket: populated, messages });
}

export async function triage(req: AuthenticatedRequest, res: Response) {
  const ticket = await getTicketForUser(req.params.id, req);
  if (req.user!.role === 'customer' && ticket.customerId.toString() !== req.user!.id) throw new AppError(403, 'Forbidden');
  const body = triageInputSchema.parse(req.body);
  try {
    const ai = await Promise.race([
      triageTicket({ subject: ticket.subject, description: ticket.description, customerCategory: body.category ?? ticket.category }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI triage timeout')), 8000))
    ]);
    ticket.aiCategory = ai.category; ticket.aiPriority = ai.priority; ticket.aiSummary = ai.summary;
    ticket.aiFailed = false; ticket.aiProvider = `gemini:${process.env.GEMINI_MODEL ?? 'configured-model'}`; ticket.aiReviewed = false;
    await ticket.save();
    res.json({ ai });
  } catch {
    ticket.aiFailed = true; await ticket.save();
    res.status(503).json({ error: 'AI triage is temporarily unavailable. You can continue handling this ticket manually.', code: 'AI_UNAVAILABLE' });
  }
}

export async function updateTicket(req: AuthenticatedRequest, res: Response, io: Server) {
  const ticket = await getTicketForUser(req.params.id, req);
  const data = updateSchema.parse(req.body);
  const user = req.user!;
  if (user.role === 'customer') throw new AppError(403, 'Customers cannot modify ticket workflow', 'FORBIDDEN');
  if (user.role === 'agent' && ticket.assignedAgentId?.toString() !== user.id) throw new AppError(403, 'Ticket is not assigned to you', 'FORBIDDEN');
  if (ticket.status === 'Resolved' && data.status !== 'Resolved') throw new AppError(400, 'Reopen a resolved ticket before making workflow changes', 'RESOLVED_LOCKED');
  if (data.status === 'Resolved') throw new AppError(400, 'Use the resolve endpoint and provide a resolution note', 'RESOLUTION_REQUIRED');
  if (data.assignedAgentId) {
    const agent = await User.findOne({ _id: data.assignedAgentId, role: 'agent', isActive: true });
    if (!agent) throw new AppError(400, 'Invalid support agent', 'INVALID_AGENT');
    ticket.assignedAgentId = agent._id;
    if (ticket.status === 'New') ticket.status = 'Assigned';
  }
  Object.assign(ticket, data);
  if (data.aiCategory || data.aiPriority || data.aiSummary) ticket.aiReviewed = false;
  await ticket.save();
  io.to(`ticket:${ticket.id}`).emit('ticket:updated', { ticket });
  res.json({ ticket });
}

export async function listMessages(req: AuthenticatedRequest, res: Response) {
  const ticket = await getTicketForUser(req.params.id, req);
  const messages = await Message.find({ ticketId: ticket.id }).sort({ createdAt: 1 }).populate('senderId', 'name role');
  res.json({ messages });
}

export async function sendMessage(req: AuthenticatedRequest, res: Response, io: Server) {
  const ticket = await getTicketForUser(req.params.id, req);
  const data = messageSchema.parse(req.body);
  const user = req.user!;
  if (ticket.status === 'Resolved') throw new AppError(400, 'Resolved tickets cannot receive new messages. Reopen the ticket first.', 'RESOLVED_LOCKED');
  if (user.role === 'agent' && ticket.assignedAgentId?.toString() !== user.id) throw new AppError(403, 'Ticket is not assigned to you', 'FORBIDDEN');
  const message = await Message.create({ ticketId: ticket.id, senderId: user.id, senderRole: user.role, content: data.content });
  if (ticket.status === 'Assigned' && user.role !== 'customer') ticket.status = 'In Progress';
  ticket.lastMessageAt = new Date();
  await ticket.save();
  const populated = await Message.findById(message.id).populate('senderId', 'name role');
  io.to(`ticket:${ticket.id}`).emit('ticket:message', { message: populated, ticket });
  res.status(201).json({ message: populated, ticket });
}

export async function resolveTicket(req: AuthenticatedRequest, res: Response, io: Server) {
  const ticket = await getTicketForUser(req.params.id, req);
  const user = req.user!;
  if (!['agent', 'admin'].includes(user.role)) throw new AppError(403, 'Only support staff can resolve tickets', 'FORBIDDEN');
  if (user.role === 'agent' && ticket.assignedAgentId?.toString() !== user.id) throw new AppError(403, 'Ticket is not assigned to you', 'FORBIDDEN');
  if (ticket.status === 'Resolved') throw new AppError(400, 'Ticket is already resolved', 'ALREADY_RESOLVED');
  const data = resolveSchema.parse(req.body);
  ticket.resolutionNote = data.resolutionNote;
  ticket.status = 'Resolved';
  await ticket.save();
  await Message.create({ ticketId: ticket.id, senderId: user.id, senderRole: user.role, content: `Resolution: ${data.resolutionNote}` });
  io.to(`ticket:${ticket.id}`).emit('ticket:updated', { ticket });
  io.to(`ticket:${ticket.id}`).emit('ticket:resolved', { ticket });
  res.json({ ticket });
}

export async function reopenTicket(req: AuthenticatedRequest, res: Response, io: Server) {
  const ticket = await getTicketForUser(req.params.id, req);
  if (!['agent', 'admin'].includes(req.user!.role)) throw new AppError(403, 'Only support staff can reopen tickets', 'FORBIDDEN');
  if (req.user!.role === 'agent' && ticket.assignedAgentId?.toString() !== req.user!.id) throw new AppError(403, 'Ticket is not assigned to you', 'FORBIDDEN');
  ticket.status = 'In Progress';
  ticket.resolutionNote = undefined;
  await ticket.save();
  io.to(`ticket:${ticket.id}`).emit('ticket:updated', { ticket });
  res.json({ ticket });
}

export async function stats(req: AuthenticatedRequest, res: Response) {
  const user = req.user!;
  const match: Record<string, unknown> = user.role === 'customer' ? { customerId: oid(user.id) } : user.role === 'agent' ? { assignedAgentId: oid(user.id) } : {};
  const [total, byStatus, highPriority] = await Promise.all([
    Ticket.countDocuments(match),
    Ticket.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.countDocuments({ ...match, priority: 'High' })
  ]);
  const stats: Record<string, number> = { total, New: 0, Assigned: 0, 'In Progress': 0, Resolved: 0, highPriority };
  for (const row of byStatus) stats[row._id] = row.count;
  stats.resolutionRate = total ? Math.round((stats.Resolved / total) * 100) : 0;
  res.json({ stats });
}
