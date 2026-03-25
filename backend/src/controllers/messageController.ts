import { Response } from 'express';
import Message from '../models/Message';
import { AuthRequest } from '../middleware/authMiddleware';

// GET /messages/:roomId — fetch previous messages for a room
export const getMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { roomId } = req.params;

    // Fetch last 50 messages, populate sender username
    const messages = await Message.find({ room: roomId })
      .populate('sender', 'username')
      .sort({ createdAt: 1 }) // oldest first
      .limit(50);

    res.json(messages);
  } catch {
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
};
