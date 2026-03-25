import { Server, Socket } from 'socket.io';
import Message from '../models/Message';
import User from '../models/User';

// Track online users: Map<userId, username>
const onlineUsers = new Map<string, string>();

export const initSocket = (io: Server): void => {
  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ─── EVENT: user_online ───────────────────────────────────────────────────
    // Client sends this right after connecting with their userId
    socket.on('user_online', async ({ userId, username }: { userId: string; username: string }) => {
      // Store socket-to-user mapping using socket.data
      socket.data.userId = userId;
      socket.data.username = username;

      // Add to online users map
      onlineUsers.set(userId, username);

      // Mark user as online in DB
      await User.findByIdAndUpdate(userId, { isOnline: true });

      // Broadcast updated online users list to everyone
      io.emit('online_users', Array.from(onlineUsers, ([id, name]) => ({ id, username: name })));
      console.log(`👤 ${username} is online`);
    });

    // ─── EVENT: join_room ─────────────────────────────────────────────────────
    // Client sends this when they enter a chat room
    socket.on('join_room', (roomId: string) => {
      socket.join(roomId);
      console.log(`${socket.data.username} joined room: ${roomId}`);
    });

    // ─── EVENT: leave_room ───────────────────────────────────────────────────
    // Client sends this when they leave a chat room
    socket.on('leave_room', (roomId: string) => {
      socket.leave(roomId);
    });

    // ─── EVENT: send_message ─────────────────────────────────────────────────
    // Client sends a message; we save it to DB then broadcast to the room
    socket.on(
      'send_message',
      async ({
        roomId,
        content,
        senderId,
        senderUsername,
      }: {
        roomId: string;
        content: string;
        senderId: string;
        senderUsername: string;
      }) => {
        try {
          // Persist message to MongoDB
          const message = await Message.create({
            content,
            sender: senderId,
            room: roomId,
          });

          // Build payload to emit back to clients in the room
          const payload = {
            _id: message._id,
            content: message.content,
            sender: { _id: senderId, username: senderUsername },
            room: roomId,
            createdAt: message.createdAt,
          };

          // Broadcast message to everyone in the room (including sender)
          io.to(roomId).emit('receive_message', payload);
        } catch (err) {
          console.error('Error saving message:', err);
        }
      }
    );

    // ─── EVENT: typing ────────────────────────────────────────────────────────
    // Broadcast to others in the room that a user is typing
    socket.on('typing', ({ roomId, username }: { roomId: string; username: string }) => {
      // socket.to() sends to everyone in room EXCEPT the sender
      socket.to(roomId).emit('typing', { username });
    });

    // ─── EVENT: stop_typing ───────────────────────────────────────────────────
    socket.on('stop_typing', ({ roomId, username }: { roomId: string; username: string }) => {
      socket.to(roomId).emit('stop_typing', { username });
    });

    // ─── EVENT: disconnect ────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      const { userId, username } = socket.data;

      if (userId) {
        // Remove from online users map
        onlineUsers.delete(userId);

        // Mark user as offline in DB
        await User.findByIdAndUpdate(userId, { isOnline: false });

        // Broadcast updated list
        io.emit('online_users', Array.from(onlineUsers, ([id, name]) => ({ id, username: name })));
        io.emit('user_offline', { userId, username });

        console.log(`👤 ${username} went offline`);
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};
