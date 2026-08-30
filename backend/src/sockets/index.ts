import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models/User';

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.FRONTEND_URL, credentials: true }
  });

  io.use(async (socket, next) => {
    try {
      const cookie = socket.handshake.headers.cookie || '';
      const match = cookie.match(new RegExp(`${env.COOKIE_NAME}=([^;]+)`));
      if (!match) return next(new Error('Unauthorized'));
      const payload = jwt.verify(match[1], env.JWT_SECRET) as jwt.JwtPayload;
      const user = await User.findById(String(payload.sub));
      if (!user?.isActive) return next(new Error('Unauthorized'));
      socket.data.user = { id: user.id, role: user.role, name: user.name };
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('ticket:join', (ticketId: string) => socket.join(`ticket:${ticketId}`));
    socket.on('ticket:leave', (ticketId: string) => socket.leave(`ticket:${ticketId}`));
  });

  return io;
}
