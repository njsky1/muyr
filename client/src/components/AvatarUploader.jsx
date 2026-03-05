'use client';

import { useState, useCallback, useRef } from 'react';
import Cropper from 'react-easy-crop';
import { toast } from 'react-hot-toast';
import { authAPI } from '../../lib/api';

// 裁剪图片生成函数
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.src = url;
  });

// 从 canvas 获取裁剪后的图片
const getCroppedImg = async (imageSrc, crop) => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const maxSize = Math.max(image.width, image.height);
  const safeArea = 2 * ((maxSize / 2) * Math.sqrt(2));

  canvas.width = safeArea;
  canvas.height = safeArea;

  if (ctx) {
    ctx.translate(safeArea / 2, safeArea / 2);
    ctx.rotate((crop.rotation * Math.PI) / 180);
    ctx.translate(-safeArea / 2, -safeArea / 2);

    ctx.drawImage(
      image,
      safeArea / 2 - image.width * 0.5,
      safeArea / 2 - image.height * 0.5
    );
  }

  const croppedCanvas = document.createElement('canvas');
  const croppedCtx = croppedCanvas.getContext('2d');

  const pixelRatio = window.devicePixelRatio || 1;
  croppedCanvas.width = 400 * pixelRatio;
  croppedCanvas.height = 400 * pixelRatio;

  if (croppedCtx) {
    croppedCtx.scale(pixelRatio, pixelRatio);
    croppedCtx.imageSmoothingQuality = 'high';

    croppedCtx.drawImage(
      canvas,
      crop.x - (safeArea - image.width) / 2,
      crop.y - (safeArea - image.height) / 2,
      crop.width,
      crop.height,
      0,
      0,
      400,
      400
    );
  }

  return new Promise((resolve) => {
    croppedCanvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      }
    }, 'image/jpeg', 0.85);
  });
};

export default function AvatarUploader({ currentAvatar, onAvatarUpdate }) {
  const [showModal, setShowModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageSrc, setImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(currentAvatar || '');
  const fileInputRef = useRef(null);

  // 处理文件选择
  const handleFileSelect = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('不支持的文件格式，请上传 JPG、PNG 或 GIF 格式的图片');
      return;
    }

    // 验证文件大小 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('文件大小不能超过 5MB');
      return;
    }

    setSelectedFile(file);

    // 创建预览 URL
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result);
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);

    setShowModal(true);
  }, []);

  // 处理裁剪区域变化
  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // 处理上传
  const handleUpload = async () => {
    if (!croppedAreaPixels || !imageSrc) return;

    setUploading(true);

    try {
      // 获取裁剪后的图片
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      
      // 创建 FormData
      const formData = new FormData();
      formData.append('avatar', croppedBlob, 'avatar.jpg');

      // 上传到服务器
      const response = await authAPI.updateAvatar(formData);
      
      if (response.data.success) {
        toast.success('头像上传成功');
        setShowModal(false);
        
        // 通知父组件更新
        if (onAvatarUpdate) {
          onAvatarUpdate(response.data.data.avatarUrl);
        }
      }
    } catch (error) {
      console.error('上传失败:', error);
      toast.error(error.response?.data?.error || '上传失败，请稍后重试');
    } finally {
      setUploading(false);
    }
  };

  // 打开文件选择器
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // 关闭弹窗
  const handleClose = () => {
    setShowModal(false);
    setImageSrc(null);
    setSelectedFile(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setPreviewUrl(currentAvatar || '');
  };

  return (
    <>
      {/* 头像预览区域 */}
      <div 
        className="relative w-32 h-32 rounded-full overflow-hidden cursor-pointer group mx-auto"
        onClick={handleClick}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="头像"
            className="w-full h-full object-cover group-hover:opacity-75 transition-opacity"
          />
        ) : (
          <div className="w-full h-full bg-primary-500 flex items-center justify-center text-white text-4xl font-medium group-hover:bg-primary-600 transition-colors">
            ?
          </div>
        )}
        
        {/* 悬停提示 */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-white text-sm font-medium bg-black/50 px-3 py-1 rounded-full">
            点击更换
          </span>
        </div>
      </div>

      {/* 隐藏的文件输入 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* 裁剪弹窗 */}
      {showModal && imageSrc && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-hidden">
            {/* 头部 */}
            <div className="px-6 py-4 border-b border-dark-200 flex justify-between items-center">
              <h3 className="text-lg font-bold text-dark-800 dark:text-white">
                裁剪头像
              </h3>
              <button
                onClick={handleClose}
                className="text-dark-500 hover:text-dark-700 dark:text-dark-400 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* 裁剪区域 */}
            <div className="relative h-80 bg-dark-100">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
                objectFit="horizontal-cover"
              />
            </div>

            {/* 缩放控制 */}
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
                  缩放：{Math.round(zoom * 100)}%
                </label>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full h-2 bg-dark-200 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* 预览 */}
              <div className="flex items-center justify-center space-x-4">
                <div className="text-sm text-dark-600 dark:text-dark-400">
                  预览：
                </div>
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-dark-200">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="预览"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>

              {/* 按钮 */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-dark-200">
                <button
                  onClick={handleClose}
                  className="px-4 py-2 text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg transition"
                  disabled={uploading}
                >
                  取消
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>上传中...</span>
                    </>
                  ) : (
                    <span>确认上传</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
