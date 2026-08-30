import { Router } from 'express';
import { asyncHandler } from '../utils/http';
import { requireAuth, requireRole } from '../middleware/auth';
import { createAgent, toggleAgent } from '../controllers/admin.controller';

const router = Router();
router.use(requireAuth, requireRole('admin'));
router.post('/agents', asyncHandler(createAgent));
router.patch('/agents/:id/toggle', asyncHandler(toggleAgent));

export default router;
