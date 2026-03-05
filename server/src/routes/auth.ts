/**
 * Authentication Routes
 * 认证路由：注册、登录、登出
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { Server } from 'socket.io';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { auditLogger } from '../utils/logger.js';

const router = Router();

// 验证 Schema
const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

/**
 * POST /api/auth/register
 * 用户注册
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password, username } = registerSchema.parse(req.body);

    const prisma = req.app.get('prisma') as PrismaClient;

    // 检查用户是否已存在
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      throw new AppError(
        existingUser.email === email ? 'Email already registered' : 'Username already taken',
        409
      );
    }

    // 密码加密
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        username,
      },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        role: true,
        createdAt: true,
      },
    });

    auditLogger.info({
      action: 'USER_REGISTERED',
      userId: user.id,
      email: user.email,
      ip: req.ip,
    });

    res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  })
);

/**
 * POST /api/auth/login
 * 用户登录
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);

    const prisma = req.app.get('prisma') as PrismaClient;

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      auditLogger.warn({
        action: 'LOGIN_FAILED',
        email,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });
      throw new AppError('Invalid credentials', 401);
    }

    // 检查是否被封禁
    if (user.role === 'BANNED') {
      throw new AppError('Account banned', 403);
    }

    // 生成 JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: '15m',
    });

    // 生成 Refresh Token
    const refreshToken = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 天

    // 存储会话
    await prisma.session.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt,
      },
    });

    // 更新在线状态
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    });

    auditLogger.info({
      action: 'USER_LOGIN',
      userId: user.id,
      email: user.email,
      ip: req.ip,
    });

    // 设置 HttpOnly Cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        role: user.role,
      },
    });
  })
);

/**
 * POST /api/auth/logout
 * 用户登出
 */
router.post(
  '/logout',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await prisma.session.deleteMany({
        where: { token: refreshToken },
      });
    }

    // 更新在线状态
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { isOnline: false },
    });

    res.clearCookie('refreshToken');

    auditLogger.info({
      action: 'USER_LOGOUT',
      userId: req.user!.id,
      ip: req.ip,
    });

    res.json({ message: 'Logout successful' });
  })
);

/**
 * GET /api/auth/me
 * 获取当前用户信息
 */
router.get(
  '/me',
  authenticate(new PrismaClient()),
  asyncHandler(async (req: AuthRequest, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        bio: true,
        role: true,
        isOnline: true,
        lastSeen: true,
        createdAt: true,
        _count: {
          select: { posts: true, comments: true },
        },
      },
    });

    res.json({ user });
  })
);

/**
 * POST /api/auth/refresh
 * 刷新访问令牌
 */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const prisma = req.app.get('prisma') as PrismaClient;
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      throw new AppError('Refresh token required', 401);
    }

    // 验证会话
    const session = await prisma.session.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    // 生成新的访问令牌
    const token = jwt.sign({ userId: session.userId }, process.env.JWT_SECRET!, {
      expiresIn: '15m',
    });

    res.json({ token });
  })
);

export default (prisma: PrismaClient, io: Server) => {
  router.app.set('prisma', prisma);
  return router;
};
