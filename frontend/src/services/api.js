import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add Token Interceptor
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('splitscount_token') || localStorage.getItem('splitsmart_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

export const groupAPI = {
  getGroups: () => api.get('/groups'),
  getGroupById: (id) => api.get(`/groups/${id}`),
  createGroup: (data) => api.post('/groups', data),
  joinGroup: (inviteCode) => api.post('/groups/join', { invite_code: inviteCode }),
  addMember: (groupId, data) => api.post(`/groups/${groupId}/members`, data),
  deleteGroup: (id) => api.delete(`/groups/${id}`)
};

export const expenseAPI = {
  createExpense: (groupId, data) => api.post(`/expenses/group/${groupId}`, data),
  deleteExpense: (id) => api.delete(`/expenses/${id}`)
};

export const settlementAPI = {
  createSettlement: (groupId, data) => api.post(`/settlements/group/${groupId}`, data)
};

export const analyticsAPI = {
  getAnalytics: (groupId) => api.get(`/analytics/group/${groupId}`),
  getExportUrl: (groupId) => `/api/analytics/group/${groupId}/export`
};

export default api;
