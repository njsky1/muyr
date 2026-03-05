import { create } from 'zustand';
import { authAPI } from '../lib/api';
import { socketService } from '../lib/socket';

const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  // 初始化 - 检查本地存储
  initialize: () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ token, user, isAuthenticated: true, isLoading: false });
        
        // 连接 Socket
        socketService.connect(token);
        
        // 验证 token 是否有效
        authAPI.getMe()
          .then(() => {
            // token 有效，保持登录状态
          })
          .catch(() => {
            // token 无效，清除登录状态
            get().logout();
          });
      } catch (error) {
        set({ isLoading: false });
      }
    } else {
      set({ isLoading: false });
    }
  },

  // 登录
  login: async (email, password) => {
    try {
      const response = await authAPI.login({ email, password });
      const { token, user } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      set({ token, user, isAuthenticated: true });

      // 连接 Socket
      socketService.connect(token);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || '登录失败',
      };
    }
  },

  // 注册
  register: async (username, email, password) => {
    try {
      const response = await authAPI.register({ username, email, password });
      const { token, user } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      set({ token, user, isAuthenticated: true });

      // 连接 Socket
      socketService.connect(token);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || '注册失败',
      };
    }
  },

  // 登出
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // 断开 Socket
    socketService.disconnect();
    
    set({ user: null, token: null, isAuthenticated: false });
  },

  // 更新用户信息
  updateUser: (userData) => {
    const updatedUser = { ...get().user, ...userData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  // 刷新用户信息
  refreshUser: async () => {
    try {
      const response = await authAPI.getMe();
      const user = response.data.user;
      
      localStorage.setItem('user', JSON.stringify(user));
      set({ user });
      
      return user;
    } catch (error) {
      get().logout();
      throw error;
    }
  },
}));

export default useAuthStore;
