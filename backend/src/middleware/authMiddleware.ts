import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request to carry the authenticated user's id and username
export interface AuthRequest extends Request {
  user?: { id: string; username: string };
}

const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
  // Expect token in Authorization header: "Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'No token provided, authorization denied' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const secret = process.env.JWT_SECRET || 'secret';
    // Verify and decode the token
    const decoded = jwt.verify(token, secret) as { id: string; username: string };
    req.user = decoded;
    next(); // Pass control to the next handler
  } catch {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

export default authMiddleware;
