/**
 * Authentication Middleware
 * JWT 认证中间件
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AppError } from './errorHandler.js';
import { auditLogger } from '../utils/logger.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: string;
  };
}

export const authenticate = (prisma: PrismaClient) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // 从 Authorization header 获取 token
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Unauthorized - No token provided', 401);
      }

      const token = authHeader.split(' ')[1];

      // 验证 JWT
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId: string;
      };

      // 检查会话是否有效
      const session = await prisma.session.findUnique({
        where: { token },
      });

      if (!session || session.expiresAt < new Date()) {
        throw new AppError('Unauthorized - Session expired', 401);
      }

      // 获取用户信息
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
        },
      });

      if (!user) {
        throw new AppError('Unauthorized - User not found', 401);
      }

      if (user.role === 'BANNED') {
        throw new AppError('Forbidden - Account banned', 403);
      }

      // 附加用户信息到请求
      req.user = user;

      next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        next(new AppError('Unauthorized - Invalid token', 401));
      } else if (error instanceof jwt.TokenExpiredError) {
        next(new AppError('Unauthorized - Token expired', 401));
      } else {
        next(error);
      }
    }
  };
};

// 管理员权限检查
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    auditLogger.warn({
      action: 'ADMIN_ACCESS_DENIED',
      userId: req.user?.id,
      path: req.path,
      ip: req.ip,
    });
    throw new AppError('Forbidden - Admin access required', 403);
  }
  next();
};

// 审计日志中间件
export const auditLog = (prisma: PrismaClient) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    res.on('finish', async () => {
      const duration = Date.now() - startTime;
      await prisma.auditLog.create({
        data: {
          userId: req.user?.id || null,
          action: `${req.method} ${req.path}`,
          resource: req.params.id || null,
          details: {
            statusCode: res.statusCode,
            duration,
            userAgent: req.headers['user-agent'],
          },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'],
        },
      });
    });

    next();
  };
};
