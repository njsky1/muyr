import express from 'express';
import {
  getUserProfile,
  getUserTopics,
  getUserReplies,
  getOnlineUsers
} from '../controllers/userController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users/online - 获取在线用户
router.get('/online', getOnlineUsers);

// GET /api/users/:id - 获取用户资料
router.get('/:id', optionalAuth, getUserProfile);

// GET /api/users/:id/topics - 获取用户发布的话题
router.get('/:id/topics', getUserTopics);

// GET /api/users/:id/replies - 获取用户的回复
router.get('/:id/replies', getUserReplies);

export default router;
