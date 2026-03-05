/**
 * Comments Routes
 * 评论路由
 */

import { Router } from 'express';
import { PrismaClient, NotificationType } from '@prisma/client';
import { Server } from 'socket.io';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

const commentSchema = z.object({
  content: z.string().min(1, 'Content is required').max(5000, 'Content too long'),
  parentId: z.string().optional(),
});

/**
 * GET /api/comments/post/:postId
 * 获取帖子的评论列表
 */
router.get(
  '/post/:postId',
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { postId } = req.params;

    const comments = await prisma.comment.findMany({
      where: { postId },
      include: {
        user: {
          select: { id: true, username: true, avatar: true },
        },
        replies: {
          include: {
            user: {
              select: { id: true, username: true, avatar: true },
            },
          },
        },
      },
      where: { parentId: null }, // 只获取顶级评论
      orderBy: { createdAt: 'asc' },
    });

    res.json({ comments });
  })
);

/**
 * POST /api/comments/post/:postId
 * 创建评论
 */
router.post(
  '/post/:postId',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { postId } = req.params;
    const { content, parentId } = commentSchema.parse(req.body);
    const userId = req.user!.id;

    // 验证帖子存在
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      throw new AppError('Post not found', 404);
    }

    // 如果是回复评论，验证父评论存在
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({ where: { id: parentId } });
      if (!parentComment) {
        throw new AppError('Parent comment not found', 404);
      }
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        userId,
        content,
        parentId: parentId || null,
      },
      include: {
        user: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    // 创建通知 (如果是回复)
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { userId: true },
      });
      if (parentComment && parentComment.userId !== userId) {
        await prisma.notification.create({
          data: {
            userId: parentComment.userId,
            type: NotificationType.COMMENT_REPLY,
            content: `${req.user!.username} 回复了你的评论`,
            commentId: comment.id,
            postId,
          },
        });
      }
    }

    // WebSocket 通知
    const io = req.app.get('io') as Server;
    io.to(`post:${postId}`).emit('new-comment', { comment });

    res.status(201).json({ comment });
  })
);

/**
 * DELETE /api/comments/:id
 * 删除评论
 */
router.delete(
  '/:id',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const { id } = req.params;
    const userId = req.user!.id;

    const comment = await prisma.comment.findUnique({ where: { id } });

    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    if (comment.userId !== userId && req.user!.role !== 'ADMIN') {
      throw new AppError('Forbidden', 403);
    }

    await prisma.comment.delete({ where: { id } });

    res.json({ message: 'Comment deleted' });
  })
);

export default (prisma: PrismaClient, io: Server) => {
  router.app.set('prisma', prisma);
  router.app.set('io', io);
  return router;
};
