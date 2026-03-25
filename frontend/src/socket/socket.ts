import { io, Socket } from 'socket.io-client';

// Create a single socket connection to the backend
// autoConnect: false means we manually connect after the user logs in
const socket: Socket = io('http://localhost:5000', {
  autoConnect: false,
});

export default socket;
