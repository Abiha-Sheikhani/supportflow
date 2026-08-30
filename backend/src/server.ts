import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { connectDB } from './config/db';
import authRoutes from './routes/auth.routes';
import agentRoutes from './routes/agent.routes';
import adminRoutes from './routes/admin.routes';
import { ticketRoutes } from './routes/ticket.routes';
import { createSocketServer } from './sockets';
import { errorHandler, notFound } from './middleware/error';

async function main() {
  await connectDB();
  const app = express();
  const server = http.createServer(app);
  const io = createSocketServer(server);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get('/health', (_req, res) => res.json({ ok: true, service: 'supportflow-api', time: new Date().toISOString() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/tickets', ticketRoutes(io));
  app.use('/api/agents', agentRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  server.listen(env.PORT, () => console.log(`SupportFlow API listening on ${env.PORT}`));
}

main().catch((error) => { console.error(error); process.exit(1); });
