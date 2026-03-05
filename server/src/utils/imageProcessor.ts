import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

export interface ProcessedImage {
  originalPath: string;
  processedPath: string;
  thumbnailPath: string;
  url: string;
  thumbnailUrl: string;
}

/**
 * 处理上传的头像图片
 * - 裁剪为正方形（400x400）
 * - 压缩优化质量
 * - 清除 EXIF 元数据
 * - 生成缩略图（100x100）
 */
export async function processAvatar(filePath: string): Promise<ProcessedImage> {
  const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');
  const processedDir = path.join(uploadDir, 'processed');
  const thumbnailDir = path.join(uploadDir, 'thumbnails');
  
  // 确保目录存在
  if (!fs.existsSync(processedDir)) {
    fs.mkdirSync(processedDir, { recursive: true });
  }
  if (!fs.existsSync(thumbnailDir)) {
    fs.mkdirSync(thumbnailDir, { recursive: true });
  }
  
  const fileName = path.basename(filePath, path.extname(filePath));
  const processedPath = path.join(processedDir, `${fileName}-400.webp`);
  const thumbnailPath = path.join(thumbnailDir, `${fileName}-100.webp`);
  
  // 处理主图：裁剪为正方形并压缩
  await sharp(filePath)
    .rotate() // 自动根据 EXIF 旋转
    .resize(400, 400, {
      fit: 'cover',
      position: 'center'
    })
    .webp({ quality: 85 })
    .toFile(processedPath);
  
  // 生成缩略图
  await sharp(filePath)
    .rotate()
    .resize(100, 100, {
      fit: 'cover',
      position: 'center'
    })
    .webp({ quality: 80 })
    .toFile(thumbnailPath);
  
  // 生成 URL 路径
  const url = `/uploads/avatars/processed/${path.basename(processedPath)}`;
  const thumbnailUrl = `/uploads/avatars/thumbnails/${path.basename(thumbnailPath)}`;
  
  return {
    originalPath: filePath,
    processedPath,
    thumbnailPath,
    url,
    thumbnailUrl
  };
}

/**
 * 删除头像文件
 */
export async function deleteAvatarFiles(paths: string[]): Promise<void> {
  for (const filePath of paths) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error(`删除文件失败：${filePath}`, error);
    }
  }
}
