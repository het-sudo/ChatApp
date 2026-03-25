import { Router } from 'express';
import { getMessages } from '../controllers/messageController';
import authMiddleware from '../middleware/authMiddleware';

const router = Router();

// All message routes require authentication
router.use(authMiddleware);

// GET /messages/:roomId
router.get('/:roomId', getMessages);

export default router;
