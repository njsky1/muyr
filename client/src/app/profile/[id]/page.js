'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { usersAPI, topicsAPI } from '../lib/api';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

dayjs.extend(require('dayjs/plugin/relativeTime'));
dayjs.locale('zh-cn');

export default function ProfilePage() {
  const params = useParams();
  const [user, setUser] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
    loadUserTopics();
  }, [params.id]);

  const loadProfile = async () => {
    try {
      const response = await usersAPI.getProfile(params.id);
      setUser(response.data.user);
    } catch (error) {
      console.error('加载用户资料失败:', error);
    }
  };

  const loadUserTopics = async () => {
    try {
      const response = await usersAPI.getTopics(params.id, { limit: 10 });
      setTopics(response.data.topics);
    } catch (error) {
      console.error('加载用户话题失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-8 text-center">
          <h2 className="text-2xl font-bold text-dark-800 dark:text-white mb-4">
            用户不存在
          </h2>
          <Link href="/" className="text-primary-600 hover:text-primary-700">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 左侧栏 - 用户信息 */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
            <div className="text-center mb-6">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-24 h-24 rounded-full mx-auto mb-4"
                />
              ) : (
                <div className="w-24 h-24 rounded-full mx-auto mb-4 bg-primary-500 flex items-center justify-center text-white text-3xl font-medium">
                  {user.username?.[0]?.toUpperCase()}
                </div>
              )}
              <h2 className="text-xl font-bold text-dark-800 dark:text-white mb-1">
                {user.username}
              </h2>
              {user.bio && (
                <p className="text-dark-600 dark:text-dark-400">{user.bio}</p>
              )}
            </div>

            <div className="border-t border-dark-200 pt-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">角色</span>
                <span className="font-medium text-dark-800 dark:text-white">
                  {user.role === 'admin' ? '管理员' : user.role === 'moderator' ? '版主' : '用户'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">状态</span>
                <span className={`font-medium ${user.isOnline ? 'text-green-600' : 'text-gray-500'}`}>
                  {user.isOnline ? '🟢 在线' : '⚫ 离线'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">加入时间</span>
                <span className="font-medium text-dark-800 dark:text-white">
                  {dayjs(user.createdAt).format('YYYY-MM-DD')}
                </span>
              </div>
            </div>

            <div className="border-t border-dark-200 mt-4 pt-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary-600">{user.stats?.topicCount || 0}</div>
                  <div className="text-sm text-dark-600 dark:text-dark-400">话题</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary-600">{user.stats?.replyCount || 0}</div>
                  <div className="text-sm text-dark-600 dark:text-dark-400">回复</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧 - 用户发布的内容 */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
            <h3 className="text-xl font-bold text-dark-800 dark:text-white mb-6">
              发布的话题
            </h3>

            {topics.length === 0 ? (
              <p className="text-center text-dark-500 py-8">
                暂无发布的话题
              </p>
            ) : (
              <div className="space-y-4">
                {topics.map((topic) => (
                  <Link
                    key={topic._id}
                    href={`/topics/${topic._id}`}
                    className="block p-4 rounded-lg border border-dark-200 hover:border-primary-300 hover:shadow-sm transition"
                  >
                    <h4 className="text-lg font-semibold text-dark-800 dark:text-white mb-2">
                      {topic.title}
                    </h4>
                    <p className="text-dark-600 dark:text-dark-400 line-clamp-2 mb-2">
                      {topic.content}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-dark-500">
                      <span>{dayjs(topic.createdAt).format('YYYY-MM-DD HH:mm')}</span>
                      <span>👁 {topic.views}</span>
                      <span>💬 {topic.replyCount}</span>
                      <span>👍 {topic.likes}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
