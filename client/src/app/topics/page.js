'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { topicsAPI } from '../lib/api';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

export default function TopicsPage() {
  const [topics, setTopics] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchTopics = async (pageNum = 1) => {
    setLoading(true);
    try {
      const response = await topicsAPI.getList({
        page: pageNum,
        limit: 20,
        category: category || undefined,
        search: search || undefined,
      });
      setTopics(response.data.topics);
      setTotalPages(response.data.pagination.pages);
      setPage(pageNum);
    } catch (error) {
      console.error('加载话题失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopics(1);
  }, [category, search]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTopics(1);
  };

  const getCategoryColor = (cat) => {
    const colors = {
      技术: 'bg-blue-100 text-blue-800',
      分享: 'bg-green-100 text-green-800',
      问答: 'bg-yellow-100 text-yellow-800',
      讨论: 'bg-purple-100 text-purple-800',
      公告: 'bg-red-100 text-red-800',
      其他: 'bg-gray-100 text-gray-800',
    };
    return colors[cat] || colors.其他;
  };

  const categories = ['技术', '分享', '问答', '讨论', '公告', '其他'];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* 主内容区 */}
        <div className="flex-1">
          {/* 搜索和筛选 */}
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-4 mb-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="搜索话题..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 px-4 py-2 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-4 py-2 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500"
              >
                <option value="">所有分类</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <button
                type="submit"
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
              >
                搜索
              </button>
            </form>
          </div>

          {/* 话题列表 */}
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-dark-500">加载中...</p>
            </div>
          ) : topics.length === 0 ? (
            <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-8 text-center">
              <p className="text-dark-500">暂无话题</p>
            </div>
          ) : (
            <div className="space-y-4">
              {topics.map((topic) => (
                <Link
                  key={topic._id}
                  href={`/topics/${topic._id}`}
                  className="block bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(topic.category)}`}>
                          {topic.category}
                        </span>
                        {topic.tags?.slice(0, 3).map((tag, idx) => (
                          <span key={idx} className="px-2 py-1 rounded text-xs bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-300">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <h3 className="text-xl font-semibold text-dark-800 dark:text-white mb-2 hover:text-primary-600">
                        {topic.title}
                      </h3>
                      <p className="text-dark-600 dark:text-dark-400 line-clamp-2 mb-4">
                        {topic.content}
                      </p>
                      <div className="flex items-center space-x-4 text-sm text-dark-500">
                        <div className="flex items-center space-x-2">
                          {topic.author?.avatar ? (
                            <img src={topic.author.avatar} alt="" className="w-6 h-6 rounded-full" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs">
                              {topic.author?.username?.[0]?.toUpperCase()}
                            </div>
                          )}
                          <span>{topic.author?.username}</span>
                        </div>
                        <span>•</span>
                        <span>{dayjs(topic.createdAt).format('YYYY-MM-DD HH:mm')}</span>
                        <span>•</span>
                        <span className="flex items-center">
                          <span className="mr-1">👁</span>{topic.views}
                        </span>
                        <span className="flex items-center">
                          <span className="mr-1">💬</span>{topic.replyCount}
                        </span>
                        <span className="flex items-center">
                          <span className="mr-1">👍</span>{topic.likes}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="mt-6 flex justify-center space-x-2">
              <button
                onClick={() => fetchTopics(page - 1)}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-dark-300 disabled:opacity-50 disabled:cursor-not-allowed text-dark-700 dark:text-dark-300 hover:bg-dark-50"
              >
                上一页
              </button>
              <span className="px-4 py-2 text-dark-600 dark:text-dark-400">
                第 {page} / {totalPages} 页
              </span>
              <button
                onClick={() => fetchTopics(page + 1)}
                disabled={page === totalPages}
                className="px-4 py-2 rounded-lg border border-dark-300 disabled:opacity-50 disabled:cursor-not-allowed text-dark-700 dark:text-dark-300 hover:bg-dark-50"
              >
                下一页
              </button>
            </div>
          )}
        </div>

        {/* 侧边栏 */}
        <div className="lg:w-80 space-y-6">
          <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
            <h3 className="text-lg font-bold text-dark-800 dark:text-white mb-4">
              📊 论坛统计
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">总话题数</span>
                <span className="font-semibold text-dark-800 dark:text-white">{topics.length}+</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">总回复数</span>
                <span className="font-semibold text-dark-800 dark:text-white">500+</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-600 dark:text-dark-400">注册用户</span>
                <span className="font-semibold text-dark-800 dark:text-white">100+</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg shadow-sm p-6 text-white">
            <h3 className="text-lg font-bold mb-4">🚀 快速开始</h3>
            <p className="mb-4 text-primary-100">
              参与讨论，分享你的想法和经验
            </p>
            <Link
              href="/topics/new"
              className="block w-full text-center py-2 bg-white text-primary-700 rounded-lg font-medium hover:bg-primary-50 transition"
            >
              发布话题
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
