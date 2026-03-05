import express from 'express';
import {
  getTopics,
  getTopic,
  createTopic,
  updateTopic,
  deleteTopic,
  likeTopic,
  getHotTopics
} from '../controllers/topicController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { topicValidator, validate } from '../middleware/validators.js';

const router = express.Router();

// GET /api/topics - 获取话题列表
router.get('/', optionalAuth, getTopics);

// GET /api/topics/hot - 获取热门话题
router.get('/hot', getHotTopics);

// POST /api/topics - 创建话题（需要登录）
router.post('/', protect, topicValidator, validate, createTopic);

// GET /api/topics/:id - 获取话题详情
router.get('/:id', optionalAuth, getTopic);

// PUT /api/topics/:id - 更新话题（需要登录）
router.put('/:id', protect, topicValidator, validate, updateTopic);

// DELETE /api/topics/:id - 删除话题（需要登录）
router.delete('/:id', protect, deleteTopic);

// POST /api/topics/:id/like - 点赞话题（需要登录）
router.post('/:id/like', protect, likeTopic);

export default router;
