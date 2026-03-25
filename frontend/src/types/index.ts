// Shared TypeScript interfaces used across the frontend

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Room {
  _id: string;
  name: string;
  description: string;
  createdBy: { _id: string; username: string };
}

export interface Message {
  _id: string;
  content: string;
  sender: { _id: string; username: string };
  room: string;
  createdAt: string;
}

export interface OnlineUser {
  id: string;
  username: string;
}
