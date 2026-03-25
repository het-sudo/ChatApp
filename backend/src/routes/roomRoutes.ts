import { Router } from 'express';
import { getRooms, createRoom } from '../controllers/roomController';
import authMiddleware from '../middleware/authMiddleware';

const router = Router();

// All room routes require authentication
router.use(authMiddleware);

// GET /rooms
router.get('/', getRooms);

// POST /rooms
router.post('/', createRoom);

export default router;
