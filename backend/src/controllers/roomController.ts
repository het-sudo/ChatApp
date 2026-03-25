import { Response } from 'express';
import Room from '../models/Room';
import { AuthRequest } from '../middleware/authMiddleware';

// GET /rooms — fetch all rooms
export const getRooms = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rooms = await Room.find().populate('createdBy', 'username').sort({ createdAt: -1 });
    res.json(rooms);
  } catch {
    res.status(500).json({ message: 'Failed to fetch rooms' });
  }
};

// POST /rooms — create a new room
export const createRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description } = req.body;
    const userId = req.user?.id;

    // Check if room with same name exists
    const existing = await Room.findOne({ name });
    if (existing) {
      res.status(400).json({ message: 'A room with this name already exists' });
      return;
    }

    const room = await Room.create({ name, description, createdBy: userId });
    res.status(201).json(room);
  } catch {
    res.status(500).json({ message: 'Failed to create room' });
  }
};
