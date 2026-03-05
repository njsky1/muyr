'use client';

import React, { useState, useEffect } from 'react';
import AvatarUploader from '../../components/AvatarUploader';
import Avatar from '../../components/Avatar';

interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  role: 'USER' | 'ADMIN' | 'BANNED';
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  _count?: {
    posts: number;
    comments: number;
  };
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState('');

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await fetch('/api/users/me', {
        credentials: 'include'
      });

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = '/login';
          return;
        }
        throw new Error('获取用户资料失败');
      }

      const data = await response.json();
      setUser(data.user);
      setBio(data.user.bio || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUploadSuccess = (avatarUrl: string) => {
    if (user) {
      setUser({ ...user, avatar: avatarUrl });
    }
  };

  const handleSaveProfile = async () => {
    try {
      const response = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ bio })
      });

      if (!response.ok) {
        throw new Error('保存失败');
      }

      const data = await response.json();
      setUser(data.user);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-500">{error || '用户不存在'}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* 头像和基本信息卡片 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* 头像上传组件 */}
            <AvatarUploader
              currentAvatar={user.avatar}
              username={user.username}
              onUploadSuccess={handleAvatarUploadSuccess}
            />

            {/* 用户信息 */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{user.username}</h1>
                {user.role === 'ADMIN' && (
                  <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded">管理员</span>
                )}
                {user.isOnline && (
                  <span className="flex items-center text-green-600 text-sm">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                    在线
                  </span>
                )}
              </div>

              <p className="text-gray-500 text-sm mb-4">{user.email}</p>

              {/* 个人简介 */}
              {isEditing ? (
                <div className="mb-4">
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={500}
                    rows={3}
                    className="w-full border border-gray-300 rounded p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="介绍一下自己吧..."
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setBio(user.bio || '');
                      }}
                      className="px-3 py-1 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveProfile}
                      className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      保存
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mb-4">
                  <p className="text-gray-700 text-sm">
                    {user.bio || '这个人很懒，什么都没写~'}
                  </p>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-sm text-blue-600 hover:text-blue-700 mt-2"
                  >
                    编辑简介
                  </button>
                </div>
              )}

              {/* 统计信息 */}
              <div className="flex justify-center md:justify-start gap-6 text-sm">
                <div>
                  <span className="font-semibold text-gray-900">{user._count?.posts || 0}</span>
                  <span className="text-gray-500 ml-1">帖子</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-900">{user._count?.comments || 0}</span>
                  <span className="text-gray-500 ml-1">评论</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-900">
                    {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                  <span className="text-gray-500 ml-1">加入</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 最近活动 */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">最近活动</h2>
          <div className="text-gray-500 text-sm">
            暂无活动记录
          </div>
        </div>
      </div>
    </div>
  );
}
