import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import socket from '../socket/socket';
import api from '../api/axios';
import { Room, Message, OnlineUser } from '../types';
import CreateRoomModal from '../components/CreateRoomModal';

const ChatPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // State
  const [rooms, setRooms]               = useState<Room[]>([]);
  const [activeRoom, setActiveRoom]     = useState<Room | null>(null);
  const [messages, setMessages]         = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers]   = useState<OnlineUser[]>([]);
  const [messageText, setMessageText]   = useState('');
  const [typingUsers, setTypingUsers]   = useState<string[]>([]);
  const [showModal, setShowModal]       = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  // ─── Fetch Rooms ────────────────────────────────────────────────────────────
  const fetchRooms = useCallback(async () => {
    try {
      const res = await api.get('/rooms');
      setRooms(res.data);
    } catch {
      console.error('Failed to fetch rooms');
    }
  }, []);

  // ─── Fetch Messages for active room ─────────────────────────────────────────
  const fetchMessages = useCallback(async (roomId: string) => {
    try {
      const res = await api.get(`/messages/${roomId}`);
      setMessages(res.data);
    } catch {
      console.error('Failed to fetch messages');
    }
  }, []);

  // ─── Socket Setup ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    // Connect socket if not already connected
    if (!socket.connected) socket.connect();

    // Tell server this user is online
    socket.emit('user_online', { userId: user.id, username: user.username });

    // Listen for online users list updates
    socket.on('online_users', (users: OnlineUser[]) => {
      setOnlineUsers(users);
    });

    // Listen for incoming messages
    socket.on('receive_message', (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    // Typing indicators
    socket.on('typing', ({ username }: { username: string }) => {
      setTypingUsers((prev) => (prev.includes(username) ? prev : [...prev, username]));
    });

    socket.on('stop_typing', ({ username }: { username: string }) => {
      setTypingUsers((prev) => prev.filter((u) => u !== username));
    });

    // Cleanup socket listeners on unmount
    return () => {
      socket.off('online_users');
      socket.off('receive_message');
      socket.off('typing');
      socket.off('stop_typing');
      socket.disconnect();
    };
  }, [user]);

  // ─── Initial data load ───────────────────────────────────────────────────────
  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // ─── Join a Room ─────────────────────────────────────────────────────────────
  const joinRoom = (room: Room) => {
    // Leave previous room
    if (activeRoom) {
      socket.emit('leave_room', activeRoom._id);
    }

    setActiveRoom(room);
    setMessages([]);
    setTypingUsers([]);

    // Tell server we joined this room (for targeted broadcasts)
    socket.emit('join_room', room._id);

    // Load message history
    fetchMessages(room._id);
  };

  // ─── Send Message ────────────────────────────────────────────────────────────
  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !activeRoom || !user) return;

    // Emit message to server
    socket.emit('send_message', {
      roomId:         activeRoom._id,
      content:        messageText.trim(),
      senderId:       user.id,
      senderUsername: user.username,
    });

    // Stop typing indicator
    socket.emit('stop_typing', { roomId: activeRoom._id, username: user.username });
    setMessageText('');
  };

  // ─── Typing Indicator ────────────────────────────────────────────────────────
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageText(e.target.value);
    if (!activeRoom || !user) return;

    socket.emit('typing', { roomId: activeRoom._id, username: user.username });

    // Stop typing after 2 seconds of inactivity
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId: activeRoom._id, username: user.username });
    }, 2000);
  };

  // ─── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    socket.disconnect();
    logout();
    navigate('/');
  };

  // Format timestamp for display
  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="chat-layout">
      {/* ── Left Sidebar: Rooms ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Rooms</h2>
          <button
            id="btn-create-room"
            className="btn-icon"
            title="Create a new room"
            onClick={() => setShowModal(true)}
          >
            +
          </button>
        </div>

        <div className="rooms-list">
          {rooms.length === 0 && (
            <p style={{ padding: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
              No rooms yet. Create one!
            </p>
          )}
          {rooms.map((room) => (
            <div
              key={room._id}
              id={`room-${room._id}`}
              className={`room-item ${activeRoom?._id === room._id ? 'active' : ''}`}
              onClick={() => joinRoom(room)}
            >
              <span className="room-hash">#</span>
              <span>{room.name}</span>
            </div>
          ))}
        </div>

        {/* Current user info */}
        <div className="sidebar-footer">
          <div className="user-avatar">{user?.username[0].toUpperCase()}</div>
          <div className="user-info">
            <div className="user-info-name">{user?.username}</div>
            <div className="user-info-status">
              <span className="status-dot" /> Online
            </div>
          </div>
          <button
            id="btn-logout"
            className="btn-logout"
            title="Logout"
            onClick={handleLogout}
          >
            ⏻
          </button>
        </div>
      </aside>

      {/* ── Main Chat Area ── */}
      <main className="chat-main">
        {activeRoom ? (
          <>
            {/* Room header */}
            <div className="chat-header">
              <span className="chat-header-icon">#</span>
              <div>
                <h2>{activeRoom.name}</h2>
                {activeRoom.description && <p>{activeRoom.description}</p>}
              </div>
            </div>

            {/* Messages */}
            <div className="messages-container" id="messages-list">
              {messages.map((msg) => {
                const isOwn = msg.sender._id === user?.id;
                return (
                  <div
                    key={msg._id}
                    className={`message-row ${isOwn ? 'own' : ''}`}
                  >
                    <div className="msg-avatar">
                      {msg.sender.username[0].toUpperCase()}
                    </div>
                    <div className="msg-content">
                      <div className="msg-meta">
                        <span className="name">{msg.sender.username}</span>
                        <span className="time">{formatTime(msg.createdAt)}</span>
                      </div>
                      <div className="msg-bubble">{msg.content}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Typing indicator */}
            <div className="typing-indicator" id="typing-indicator">
              {typingUsers.length > 0 && (
                <>
                  <div className="typing-dots">
                    <span /><span /><span />
                  </div>
                  {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                </>
              )}
            </div>

            {/* Message input */}
            <div className="chat-input-area">
              <form className="chat-input-form" onSubmit={sendMessage}>
                <input
                  id="message-input"
                  className="chat-input"
                  type="text"
                  placeholder={`Message #${activeRoom.name}`}
                  value={messageText}
                  onChange={handleTyping}
                  autoComplete="off"
                />
                <button
                  id="btn-send"
                  type="submit"
                  className="btn-send"
                  disabled={!messageText.trim()}
                  title="Send message"
                >
                  ➤
                </button>
              </form>
            </div>
          </>
        ) : (
          /* Empty state when no room selected */
          <div className="empty-state">
            <div className="icon">💬</div>
            <h3>Select a Room</h3>
            <p>Choose a room from the sidebar or create a new one to start chatting.</p>
          </div>
        )}
      </main>

      {/* ── Right Panel: Online Users ── */}
      <aside className="online-panel">
        <div className="online-panel-header">
          <h3>
            Online
            <span className="online-count">{onlineUsers.length}</span>
          </h3>
        </div>
        <div className="online-list" id="online-users-list">
          {onlineUsers.map((u) => (
            <div key={u.id} className="online-user-item">
              <div className="online-user-avatar">
                <div className="avatar">{u.username[0].toUpperCase()}</div>
                <div className="online-badge" title="Online" />
              </div>
              <span className="online-user-name">{u.username}</span>
            </div>
          ))}
          {onlineUsers.length === 0 && (
            <p style={{ padding: '12px 10px', fontSize: '12px', color: 'var(--text-muted)' }}>
              No users online
            </p>
          )}
        </div>
      </aside>

      {/* Create Room Modal */}
      {showModal && (
        <CreateRoomModal
          onClose={() => setShowModal(false)}
          onCreated={(room) => {
            setRooms((prev) => [room, ...prev]);
            setShowModal(false);
            joinRoom(room);
          }}
        />
      )}
    </div>
  );
};

export default ChatPage;
