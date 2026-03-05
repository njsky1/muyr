import express from 'express';
import {
  getReplies,
  createReply,
  updateReply,
  deleteReply,
  likeReply
} from '../controllers/replyController.js';
import { protect } from '../middleware/auth.js';
import { replyValidator, validate } from '../middleware/validators.js';

const router = express.Router();

// GET /api/topics/:topicId/replies - 获取话题的所有回复
router.get('/topics/:topicId', getReplies);

// POST /api/topics/:topicId/replies - 创建回复（需要登录）
router.post('/topics/:topicId', protect, replyValidator, validate, createReply);

// PUT /api/replies/:id - 更新回复（需要登录）
router.put('/:id', protect, replyValidator, validate, updateReply);

// DELETE /api/replies/:id - 删除回复（需要登录）
router.delete('/:id', protect, deleteReply);

// POST /api/replies/:id/like - 点赞回复（需要登录）
router.post('/:id/like', protect, likeReply);

export default router;
