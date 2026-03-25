import axios from 'axios';

// Base URL for all API requests
const api = axios.create({
  baseURL: 'http://localhost:5000',
});

// Attach JWT token to every request if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
