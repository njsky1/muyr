'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import AvatarUploader from '../../components/AvatarUploader';
import toast from 'react-hot-toast';

export default function EditProfilePage() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    bio: '',
  });

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const response = await authAPI.getMe();
      const userData = response.data.user;
      setFormData({
        bio: userData.bio || '',
      });
    } catch (error) {
      console.error('加载用户资料失败:', error);
      toast.error('加载用户资料失败');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authAPI.updateProfile(formData);
      updateUser(response.data.user);
      toast.success('资料更新成功');
      router.push(`/profile/${user?.id}`);
    } catch (error) {
      console.error('更新资料失败:', error);
      toast.error(error.response?.data?.error || '更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpdate = async (avatarUrl) => {
    try {
      // 更新本地用户状态
      updateUser({ ...user, avatar: avatarUrl });
    } catch (error) {
      console.error('更新头像失败:', error);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white mb-6">
          编辑个人资料
        </h1>

        <form onSubmit={handleSubmit}>
          {/* 头像上传 */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-4">
              头像
            </label>
            <AvatarUploader
              currentAvatar={user?.avatar}
              onAvatarUpdate={handleAvatarUpdate}
            />
            <p className="text-sm text-dark-500 dark:text-dark-400 mt-2 text-center">
              点击头像可上传新图片，支持 JPG、PNG、GIF 格式，最大 5MB
            </p>
          </div>

          {/* 个人简介 */}
          <div className="mb-6">
            <label htmlFor="bio" className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
              个人简介
            </label>
            <textarea
              id="bio"
              rows="4"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              className="w-full px-4 py-2 border border-dark-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-dark-700 dark:border-dark-600 dark:text-white"
              placeholder="介绍一下自己..."
              maxLength="500"
            />
            <p className="text-sm text-dark-500 dark:text-dark-400 mt-1 text-right">
              {formData.bio.length}/500
            </p>
          </div>

          {/* 提交按钮 */}
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg transition"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
