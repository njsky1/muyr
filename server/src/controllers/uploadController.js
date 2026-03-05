import multer from 'multer';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import User from '../models/User.js';

// 配置 multer 存储
const storage = multer.memoryStorage();

// 文件过滤 - 只允许图片
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件格式，请上传 JPG、PNG 或 GIF 格式的图片'), false);
  }
};

// 限制文件大小 (5MB)
const limits = {
  fileSize: 5 * 1024 * 1024 // 5MB
};

// 创建 multer 上传实例
export const upload = multer({
  storage,
  fileFilter,
  limits
});

// 验证文件头魔数（防止伪造扩展名）
const validateFileSignature = (buffer) => {
  const validSignatures = {
    'ffd8ffe0': 'jpg',
    'ffd8ffe1': 'jpg',
    'ffd8ffe2': 'jpg',
    '89504e47': 'png',
    '47494638': 'gif'
  };
  
  const fileSignature = buffer.toString('hex', 0, 4);
  return validSignatures[fileSignature] || null;
};

// 上传头像
export const uploadAvatar = async (req, res) => {
  try {
    // 检查是否有文件上传
    if (!req.file) {
      return res.status(400).json({ error: '请上传一个图片文件' });
    }

    // 验证文件签名
    const fileType = validateFileSignature(req.file.buffer);
    if (!fileType) {
      return res.status(400).json({ error: '无效的图片文件' });
    }

    // 使用 sharp 处理图片
    const processedImage = await sharp(req.file.buffer)
      .rotate() // 自动修正方向
      .resize(400, 400, { fit: 'cover' }) // 裁剪为正方形
      .jpeg({ quality: 85 }) // 转换为 JPG 并压缩
      .toBuffer();

    // 生成唯一文件名
    const filename = `avatar_${req.user._id}_${uuidv4()}.jpg`;
    
    // 确保上传目录存在
    const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // 保存文件
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, processedImage);

    // 生成 URL
    const avatarUrl = `/uploads/avatars/${filename}`;

    // 更新用户头像
    await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true }
    );

    res.json({
      success: true,
      data: {
        avatarUrl: avatarUrl,
        message: '头像上传成功'
      }
    });
  } catch (error) {
    console.error('头像上传失败:', error);
    res.status(500).json({ 
      error: error.message || '头像上传失败' 
    });
  }
};

// 删除头像
export const deleteAvatar = async (req, res) => {
  try {
    // 更新用户头像为空
    await User.findByIdAndUpdate(
      req.user._id,
      { avatar: '' },
      { new: true }
    );

    res.json({
      success: true,
      message: '头像已删除'
    });
  } catch (error) {
    console.error('删除头像失败:', error);
    res.status(500).json({ 
      error: '删除头像失败' 
    });
  }
};
