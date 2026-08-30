import { Router } from 'express';
import { asyncHandler } from '../utils/http';
import { requireAuth } from '../middleware/auth';
import { createTicket, getTicket, listMessages, listTickets, resolveTicket, reopenTicket, sendMessage, stats, triage, updateTicket } from '../controllers/ticket.controller';
import type { Server } from 'socket.io';

export function ticketRoutes(io: Server) {
  const router = Router();
  router.use(requireAuth);
  router.get('/', asyncHandler(listTickets));
  router.post('/', asyncHandler(createTicket));
  router.get('/stats', asyncHandler(stats));
  router.get('/:id', asyncHandler(getTicket));
  router.post('/:id/triage', asyncHandler(triage));
  router.patch('/:id', asyncHandler((req, res) => updateTicket(req, res, io)));
  router.get('/:id/messages', asyncHandler(listMessages));
  router.post('/:id/messages', asyncHandler((req, res) => sendMessage(req, res, io)));
  router.post('/:id/resolve', asyncHandler((req, res) => resolveTicket(req, res, io)));
  router.post('/:id/reopen', asyncHandler((req, res) => reopenTicket(req, res, io)));
  return router;
}
