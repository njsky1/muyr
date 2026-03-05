/**
 * WebSocket Handler
 * 实时通信处理
 */

import { Server, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { auditLogger } from '../utils/logger.js';

interface AuthSocket extends Socket {
  userId?: string;
}

export const setupWebSocket = (io: Server, prisma: PrismaClient) => {
  // 认证中间件
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: AuthSocket) => {
    const userId = socket.userId!;

    console.log(`🔌 User connected: ${userId}`);

    // 更新用户在线状态
    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true, lastSeen: new Date() },
    });

    // 广播用户在线状态
    io.emit('user-status', { userId, online: true });

    // 加入帖子房间 (用于接收该帖子的实时更新)
    socket.on('join-post', (postId: string) => {
      socket.join(`post:${postId}`);
      console.log(`User ${userId} joined post ${postId}`);
    });

    socket.on('leave-post', (postId: string) => {
      socket.leave(`post:${postId}`);
    });

    // 打字状态
    socket.on('typing', ({ postId, isTyping }: { postId: string; isTyping: boolean }) => {
      socket.to(`post:${postId}`).emit('user-typing', {
        userId,
        postId,
        isTyping,
      });
    });

    // 断开连接
    socket.on('disconnect', async () => {
      console.log(`🔌 User disconnected: ${userId}`);

      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: false },
      });

      io.emit('user-status', { userId, online: false });
    });

    // 审计日志
    auditLogger.info({
      action: 'WEBSOCKET_CONNECT',
      userId,
      socketId: socket.id,
    });
  });

  // 定期清理不活跃的会话
  setInterval(async () => {
    const now = new Date();
    await prisma.session.deleteMany({
      where: {
        expiresAt: {
          lt: now,
        },
      },
    });
  }, 60 * 60 * 1000); // 每小时执行一次
};
