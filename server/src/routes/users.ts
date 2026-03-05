/**
 * Users Routes
 * 用户路由
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { Server } from 'socket.io';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { avatarRateLimit } from '../middleware/avatarRateLimit.js';
import { uploadAvatar, deleteAvatar, getUserAvatar } from '../controllers/avatarController.js';

const router = Router();

const updateProfileSchema = z.object({
  username: z.string().min(3).max(50).optional(),
  bio: z.string().max(500).optional(),
  avatar: z.string().url().optional(),
});

/**
 * POST /api/users/avatar
 * 上传头像
 */
router.post(
  '/avatar',
  authenticate(new PrismaClient()),
  avatarRateLimit,
  upload.single('avatar'),
  asyncHandler(uploadAvatar)
);

/**
 * DELETE /api/users/avatar
 * 删除头像
 */
router.delete(
  '/avatar',
  authenticate(new PrismaClient()),
  asyncHandler(deleteAvatar)
);

/**
 * GET /api/users/:id/avatar
 * 获取用户头像
 */
router.get(
  '/:id/avatar',
  asyncHandler(getUserAvatar)
);

/**
 * GET /api/users/:id
 * 获取用户资料
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        avatar: true,
        bio: true,
        role: true,
        isOnline: true,
        lastSeen: true,
        createdAt: true,
        posts: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { comments: true } },
          },
        },
        _count: {
          select: { posts: true, comments: true },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({ user });
  })
);

/**
 * PUT /api/users/me
 * 更新当前用户资料
 */
router.put(
  '/me',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { username, bio, avatar } = updateProfileSchema.parse(req.body);
    const userId = req.user!.id;

    // 检查用户名是否被占用
    if (username) {
      const existing = await prisma.user.findFirst({
        where: { username, NOT: { id: userId } },
      });
      if (existing) {
        throw new AppError('Username already taken', 409);
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { username, bio, avatar },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        bio: true,
        role: true,
      },
    });

    res.json({ user: updated, message: 'Profile updated' });
  })
);

/**
 * GET /api/users
 * 获取用户列表 (管理员)
 */
router.get(
  '/',
  authenticate(new PrismaClient()),
  requireAdmin,
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          username: true,
          avatar: true,
          role: true,
          isOnline: true,
          lastSeen: true,
          createdAt: true,
          _count: { select: { posts: true, comments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    res.json({
      users,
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
 * PATCH /api/users/:id/role
 * 修改用户角色 (管理员)
 */
router.patch(
  '/:id/role',
  authenticate(new PrismaClient()),
  requireAdmin,
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const { role } = req.body as { role: 'USER' | 'ADMIN' | 'BANNED' };

    if (!['USER', 'ADMIN', 'BANNED'].includes(role)) {
      throw new AppError('Invalid role', 400);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        username: true,
        role: true,
      },
    });

    res.json({ user: updated, message: 'User role updated' });
  })
);

export default (prisma: PrismaClient, io: Server) => {
  router.app.set('prisma', prisma);
  router.app.set('io', io);
  return router;
};
