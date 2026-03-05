/**
 * Posts Routes
 * 帖子路由：CRUD 操作
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { Server } from 'socket.io';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';

const router = Router();

const postSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  content: z.string().min(1, 'Content is required').max(50000, 'Content too long'),
});

/**
 * GET /api/posts
 * 获取帖子列表 (分页)
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        skip,
        take: limit,
        include: {
          user: {
            select: { id: true, username: true, avatar: true, role: true },
          },
          _count: { select: { comments: true } },
        },
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.post.count(),
    ]);

    res.json({
      posts,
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
 * GET /api/posts/:id
 * 获取帖子详情
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, username: true, avatar: true, role: true, bio: true },
        },
        comments: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!post) {
      throw new AppError('Post not found', 404);
    }

    // 增加浏览量
    await prisma.post.update({
      where: { id },
      data: { views: post.views + 1 },
    });

    res.json({ post });
  })
);

/**
 * POST /api/posts
 * 创建帖子
 */
router.post(
  '/',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { title, content } = postSchema.parse(req.body);
    const userId = req.user!.id;

    const post = await prisma.post.create({
      data: {
        userId,
        title,
        content,
      },
      include: {
        user: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    // WebSocket 通知
    const io = req.app.get('io') as Server;
    io.emit('new-post', { post });

    res.status(201).json({ post });
  })
);

/**
 * PUT /api/posts/:id
 * 更新帖子
 */
router.put(
  '/:id',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const { title, content } = postSchema.parse(req.body);
    const userId = req.user!.id;

    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      throw new AppError('Post not found', 404);
    }

    if (post.userId !== userId && req.user!.role !== 'ADMIN') {
      throw new AppError('Forbidden', 403);
    }

    const updated = await prisma.post.update({
      where: { id },
      data: { title, content },
      include: {
        user: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    res.json({ post: updated });
  })
);

/**
 * DELETE /api/posts/:id
 * 删除帖子
 */
router.delete(
  '/:id',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const userId = req.user!.id;

    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      throw new AppError('Post not found', 404);
    }

    if (post.userId !== userId && req.user!.role !== 'ADMIN') {
      throw new AppError('Forbidden', 403);
    }

    await prisma.post.delete({ where: { id } });

    // WebSocket 通知
    const io = req.app.get('io') as Server;
    io.emit('post-deleted', { postId: id });

    res.json({ message: 'Post deleted' });
  })
);

export default (prisma: PrismaClient, io: Server) => {
  router.app.set('prisma', prisma);
  router.app.set('io', io);
  return router;
};
