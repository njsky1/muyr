'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { topicsAPI } from '../../../lib/api';
import toast from 'react-hot-toast';

const CATEGORIES = ['技术', '分享', '问答', '讨论', '公告', '其他'];

export default function NewTopicPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: '其他',
    tags: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('请填写标题和内容');
      return;
    }

    setSubmitting(true);
    try {
      const tagsArray = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag);

      const response = await topicsAPI.create({
        title: formData.title,
        content: formData.content,
        category: formData.category,
        tags: tagsArray,
      });

      toast.success('话题创建成功');
      router.push(`/topics/${response.data.topic._id}`);
    } catch (error) {
      toast.error(error.response?.data?.error || '创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white mb-6">
          发布新话题
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2"
            >
              标题
            </label>
            <input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
              placeholder="简洁明了的标题"
              maxLength={200}
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2"
            >
              分类
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tags"
              className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2"
            >
              标签（用逗号分隔）
            </label>
            <input
              id="tags"
              type="text"
              value={formData.tags}
              onChange={(e) =>
                setFormData({ ...formData, tags: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
              placeholder="React, Next.js, 前端"
            />
          </div>

          <div>
            <label
              htmlFor="content"
              className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2"
            >
              内容
            </label>
            <textarea
              id="content"
              value={formData.content}
              onChange={(e) =>
                setFormData({ ...formData, content: e.target.value })
              }
              rows={12}
              className="w-full px-4 py-3 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition resize-none"
              placeholder="详细描述你的话题..."
            />
          </div>

          <div className="flex items-center justify-end space-x-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg transition"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '发布中...' : '发布话题'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
