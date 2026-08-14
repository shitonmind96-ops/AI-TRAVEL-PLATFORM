import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data)
};

// ─── Trips ───────────────────────────────────────
export const tripsAPI = {
  getAll: (params) => api.get('/trips', { params }),
  getOne: (id) => api.get(`/trips/${id}`),
  create: (data) => api.post('/trips', data),
  update: (id, data) => api.put(`/trips/${id}`, data),
  delete: (id) => api.delete(`/trips/${id}`),
  addCollaborator: (id, data) => api.post(`/trips/${id}/collaborators`, data),
  addTimelineEvent: (id, data) => api.post(`/trips/${id}/timeline`, data),
  refreshInsights: (id) => api.post(`/trips/${id}/insights`)
};

// ─── Expenses ────────────────────────────────────
export const expensesAPI = {
  getAll: (params) => api.get('/expenses', { params }),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  delete: (id) => api.delete(`/expenses/${id}`),
  settle: (id, data) => api.post(`/expenses/${id}/settle`, data),
  voiceEntry: (data) => api.post('/expenses/voice', data)
};

// ─── Analytics ───────────────────────────────────
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getTripAnalytics: (tripId) => api.get(`/analytics/trip/${tripId}`),
  getInsights: () => api.get('/analytics/insights')
};

// ─── Notifications ────────────────────────────────
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`)
};

// ─── Weather ─────────────────────────────────────
export const weatherAPI = {
  getForecast: (params) => api.get('/weather/forecast', { params }),
  getTripWeather: (tripId) => api.get(`/weather/trip/${tripId}`),
  getRecommendations: (tripId) => api.get(`/weather/recommendations/${tripId}`)
};

// ─── Uploads ─────────────────────────────────────
export const uploadsAPI = {
  uploadTripDoc: (tripId, formData) => api.post(`/uploads/trip/${tripId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  uploadReceipt: (formData) => api.post('/uploads/receipt', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteDoc: (tripId, docId) => api.delete(`/uploads/trip/${tripId}/doc/${docId}`)
};

export default api;
