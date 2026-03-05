'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { topicsAPI } from '../lib/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

export default function Home() {
  const [topics, setTopics] = useState([]);
  const [hotTopics, setHotTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopics();
  }, []);

  const loadTopics = async () => {
    try {
      const [topicsRes, hotRes] = await Promise.all([
        topicsAPI.getList({ limit: 10 }),
        topicsAPI.getHot(5),
      ]);
      setTopics(topicsRes.data.topics);
      setHotTopics(hotRes.data.topics);
    } catch (error) {
      console.error('加载话题失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      技术: 'bg-blue-100 text-blue-800',
      分享: 'bg-green-100 text-green-800',
      问答: 'bg-yellow-100 text-yellow-800',
      讨论: 'bg-purple-100 text-purple-800',
      公告: 'bg-red-100 text-red-800',
      其他: 'bg-gray-100 text-gray-800',
    };
    return colors[category] || colors.其他;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 主内容区 */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-dark-800 dark:text-white">
                最新话题
              </h2>
              <Link
                href="/topics"
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                查看全部 →
              </Link>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto"></div>
                <p className="mt-4 text-dark-500">加载中...</p>
              </div>
            ) : topics.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-dark-500">暂无话题</p>
              </div>
            ) : (
              <div className="space-y-4">
                {topics.map((topic) => (
                  <Link
                    key={topic._id}
                    href={`/topics/${topic._id}`}
                    className="block p-4 rounded-lg border border-dark-200 hover:border-primary-300 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(
                              topic.category
                            )}`}
                          >
                            {topic.category}
                          </span>
                          <h3 className="text-lg font-semibold text-dark-800 dark:text-white hover:text-primary-600">
                            {topic.title}
                          </h3>
                        </div>
                        <p className="text-dark-600 dark:text-dark-400 line-clamp-2 mb-3">
                          {topic.content}
                        </p>
                        <div className="flex items-center space-x-4 text-sm text-dark-500">
                          <div className="flex items-center space-x-2">
                            {topic.author?.avatar ? (
                              <img
                                src={topic.author.avatar}
                                alt={topic.author.username}
                                className="w-5 h-5 rounded-full"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs">
                                {topic.author?.username?.[0]?.toUpperCase()}
                              </div>
                            )}
                            <span>{topic.author?.username}</span>
                          </div>
                          <span>•</span>
                          <span>{dayjs(topic.createdAt).fromNow()}</span>
                          <span>•</span>
                          <span>{topic.views} 浏览</span>
                          <span>•</span>
                          <span>{topic.replyCount} 回复</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 侧边栏 */}
        <div className="space-y-6">
          {/* 热门话题 */}
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
            <h3 className="text-lg font-bold text-dark-800 dark:text-white mb-4">
              🔥 热门话题
            </h3>
            <div className="space-y-3">
              {hotTopics.map((topic, index) => (
                <Link
                  key={topic._id}
                  href={`/topics/${topic._id}`}
                  className="flex items-start space-x-3 p-2 rounded hover:bg-dark-50 dark:hover:bg-dark-700 transition"
                >
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-r from-orange-400 to-red-500 text-white text-sm font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-800 dark:text-white truncate">
                      {topic.title}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-dark-500 mt-1">
                      <span>{topic.author?.username}</span>
                      <span>•</span>
                      <span>{topic.likes} 赞</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* 统计信息 */}
          <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg shadow-sm p-6 text-white">
            <h3 className="text-lg font-bold mb-4">📊 论坛统计</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold">{topics.length}+</div>
                <div className="text-primary-100 text-sm">话题</div>
              </div>
              <div>
                <div className="text-2xl font-bold">100+</div>
                <div className="text-primary-100 text-sm">用户</div>
              </div>
              <div>
                <div className="text-2xl font-bold">500+</div>
                <div className="text-primary-100 text-sm">回复</div>
              </div>
              <div>
                <div className="text-2xl font-bold">24/7</div>
                <div className="text-primary-100 text-sm">在线</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
