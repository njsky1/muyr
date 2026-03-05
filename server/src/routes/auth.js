import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  logout
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { registerValidator, loginValidator, validate } from '../middleware/validators.js';

const router = express.Router();

// POST /api/auth/register - 用户注册
router.post('/register', registerValidator, validate, register);

// POST /api/auth/login - 用户登录
router.post('/login', loginValidator, validate, login);

// GET /api/auth/me - 获取当前用户信息
router.get('/me', protect, getMe);

// PUT /api/auth/profile - 更新个人资料
router.put('/profile', protect, updateProfile);

// POST /api/auth/logout - 登出
router.post('/logout', protect, logout);

export default router;
