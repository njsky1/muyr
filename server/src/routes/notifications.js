import express from 'express';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// 所有通知接口都需要登录
router.use(protect);

// GET /api/notifications - 获取通知列表
router.get('/', getNotifications);

// PUT /api/notifications/:id/read - 标记为已读
router.put('/:id/read', markAsRead);

// PUT /api/notifications/read-all - 标记所有为已读
router.put('/read-all', markAllAsRead);

// DELETE /api/notifications/:id - 删除通知
router.delete('/:id', deleteNotification);

export default router;
