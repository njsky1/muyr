import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// 创建 axios 实例
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 添加 token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // token 过期或无效，清除并跳转登录
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// 认证 API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updateAvatar: (formData) => {
    const token = localStorage.getItem('token');
    return api.post('/upload/avatar', formData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

// 话题 API
export const topicsAPI = {
  getList: (params) => api.get('/topics', { params }),
  getHot: (limit = 10) => api.get('/topics/hot', { params: { limit } }),
  getById: (id) => api.get(`/topics/${id}`),
  create: (data) => api.post('/topics', data),
  update: (id, data) => api.put(`/topics/${id}`, data),
  delete: (id) => api.delete(`/topics/${id}`),
  like: (id) => api.post(`/topics/${id}/like`),
};

// 回复 API
export const repliesAPI = {
  getList: (topicId, params) => api.get(`/replies/topics/${topicId}`, { params }),
  create: (topicId, data) => api.post(`/replies/topics/${topicId}`, data),
  update: (id, data) => api.put(`/replies/${id}`, data),
  delete: (id) => api.delete(`/replies/${id}`),
  like: (id) => api.post(`/replies/${id}/like`),
};

// 通知 API
export const notificationsAPI = {
  getList: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

// 用户 API
export const usersAPI = {
  getProfile: (id) => api.get(`/users/${id}`),
  getTopics: (id, params) => api.get(`/users/${id}/topics`, { params }),
  getReplies: (id, params) => api.get(`/users/${id}/replies`, { params }),
  getOnline: () => api.get('/users/online'),
};

export default api;
