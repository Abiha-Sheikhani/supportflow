import { Router } from 'express';
import { asyncHandler } from '../utils/http';
import { requireAuth, requireRole } from '../middleware/auth';
import { agents } from '../controllers/agent.controller';
const router = Router();
router.get('/', requireAuth, requireRole('agent', 'admin'), asyncHandler(agents));
export default router;
