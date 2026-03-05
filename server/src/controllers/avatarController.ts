import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { processAvatar, deleteAvatarFiles } from '../utils/imageProcessor';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

/**
 * 上传头像
 * POST /api/users/avatar
 */
export const uploadAvatar = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - userId 来自 auth 中间件
    const userId = req.userId;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: '请选择要上传的图片'
      });
    }
    
    // 处理图片
    const processed = await processAvatar(req.file.path);
    
    // 获取用户当前头像信息
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { avatar: true }
    });
    
    // 删除旧头像文件（如果有）
    if (user?.avatar && !user.avatar.includes('dicebear')) {
      const oldPath = path.join(process.cwd(), 'uploads', 'avatars', 'processed', path.basename(user.avatar));
      const oldThumbPath = path.join(process.cwd(), 'uploads', 'avatars', 'thumbnails', path.basename(user.avatar));
      await deleteAvatarFiles([oldPath, oldThumbPath]);
    }
    
    // 更新用户头像
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        avatar: processed.url
      },
      select: {
        id: true,
        username: true,
        avatar: true
      }
    });
    
    // 删除原始上传文件
    try {
      fs.unlinkSync(req.file.path);
    } catch (error) {
      console.error('删除原始文件失败:', error);
    }
    
    res.status(200).json({
      success: true,
      message: '头像上传成功',
      data: {
        avatar: processed.url,
        thumbnail: processed.thumbnailUrl
      }
    });
    
  } catch (error) {
    console.error('上传头像失败:', error);
    res.status(500).json({
      success: false,
      error: '上传头像失败，请稍后重试'
    });
  }
};

/**
 * 删除头像
 * DELETE /api/users/avatar
 */
export const deleteAvatar = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - userId 来自 auth 中间件
    const userId = req.userId;
    
    // 获取用户当前头像
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { avatar: true }
    });
    
    // 删除头像文件（如果不是默认头像）
    if (user?.avatar && !user.avatar.includes('dicebear')) {
      const avatarPath = path.join(process.cwd(), 'uploads', 'avatars', 'processed', path.basename(user.avatar));
      const thumbPath = path.join(process.cwd(), 'uploads', 'avatars', 'thumbnails', path.basename(user.avatar));
      await deleteAvatarFiles([avatarPath, thumbPath]);
    }
    
    // 重置为默认头像
    const defaultAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`;
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        avatar: defaultAvatar
      }
    });
    
    res.status(200).json({
      success: true,
      message: '头像已删除，已恢复为默认头像'
    });
    
  } catch (error) {
    console.error('删除头像失败:', error);
    res.status(500).json({
      success: false,
      error: '删除头像失败，请稍后重试'
    });
  }
};

/**
 * 获取用户头像
 * GET /api/users/:id/avatar
 */
export const getUserAvatar = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        avatar: true
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        avatar: user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`,
        username: user.username
      }
    });
    
  } catch (error) {
    console.error('获取头像失败:', error);
    res.status(500).json({
      success: false,
      error: '获取头像失败，请稍后重试'
    });
  }
};
