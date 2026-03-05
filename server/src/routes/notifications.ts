/**
 * Notifications Routes
 * 通知路由
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { Server } from 'socket.io';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/notifications
 * 获取当前用户的通知列表
 */
router.get(
  '/',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, read: false } }),
    ]);

    res.json({
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  })
);

/**
 * PUT /api/notifications/:id/read
 * 标记通知为已读
 */
router.put(
  '/:id/read',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const userId = req.user!.id;

    const notification = await prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    if (notification.userId !== userId) {
      throw new AppError('Forbidden', 403);
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { read: true },
    });

    res.json({ notification: updated });
  })
);

/**
 * PUT /api/notifications/read-all
 * 标记所有通知为已读
 */
router.put(
  '/read-all',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const userId = req.user!.id;

    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });

    res.json({ message: 'All notifications marked as read' });
  })
);

/**
 * DELETE /api/notifications/:id
 * 删除通知
 */
router.delete(
  '/:id',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const userId = req.user!.id;

    const notification = await prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw new AppError('Notification not found', 404);
    }

    if (notification.userId !== userId) {
      throw new AppError('Forbidden', 403);
    }

    await prisma.notification.delete({ where: { id } });

    res.json({ message: 'Notification deleted' });
  })
);

export default (prisma: PrismaClient, io: Server) => {
  router.app.set('prisma', prisma);
  router.app.set('io', io);
  return router;
};
