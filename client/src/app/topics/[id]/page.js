'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { topicsAPI, repliesAPI } from '../../lib/api';
import useAuthStore from '../../store/authStore';
import { socketService } from '../../lib/socket';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function TopicDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [topic, setTopic] = useState(null);
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadTopic();
    loadReplies();

    // 连接 Socket
    const handleNewReply = (newReply) => {
      if (newReply.topicId === params.id) {
        setReplies((prev) => [...prev, newReply]);
        toast.success('新回复');
      }
    };

    socketService.connect(localStorage.getItem('token'));
    socketService.joinTopic(params.id);
    socketService.onNewReply(handleNewReply);

    return () => {
      socketService.leaveTopic(params.id);
      socketService.off('new:reply', handleNewReply);
    };
  }, [params.id]);

  const loadTopic = async () => {
    try {
      const response = await topicsAPI.getById(params.id);
      setTopic(response.data.topic);
    } catch (error) {
      toast.error('话题不存在');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const loadReplies = async () => {
    try {
      const response = await repliesAPI.getList(params.id, { limit: 100 });
      setReplies(response.data.replies);
    } catch (error) {
      console.error('加载回复失败:', error);
    }
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error('请先登录');
      router.push('/login');
      return;
    }

    if (!replyContent.trim()) {
      toast.error('请输入回复内容');
      return;
    }

    setSubmitting(true);
    try {
      const response = await repliesAPI.create(params.id, {
        content: replyContent,
      });

      setReplies((prev) => [...prev, response.data.reply]);
      setReplyContent('');
      toast.success('回复成功');

      // 重新加载话题以更新回复数
      loadTopic();
    } catch (error) {
      toast.error(error.response?.data?.error || '回复失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      toast.error('请先登录');
      router.push('/login');
      return;
    }

    try {
      await topicsAPI.like(params.id);
      setTopic((prev) => ({
        ...prev,
        likes: prev.likes + (prev.likedBy?.includes(user?.id) ? -1 : 1),
      }));
      toast.success('已点赞');
    } catch (error) {
      toast.error('操作失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!topic) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* 话题详情 */}
      <article className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6 mb-6">
        <div className="flex items-center space-x-2 mb-4">
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            {topic.category}
          </span>
          {topic.tags?.map((tag, index) => (
            <span
              key={index}
              className="px-3 py-1 rounded-full text-sm bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-300"
            >
              #{tag}
            </span>
          ))}
        </div>

        <h1 className="text-3xl font-bold text-dark-800 dark:text-white mb-4">
          {topic.title}
        </h1>

        <div className="flex items-center justify-between mb-6 pb-6 border-b border-dark-200">
          <div className="flex items-center space-x-3">
            {topic.author?.avatar ? (
              <img
                src={topic.author.avatar}
                alt={topic.author.username}
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-medium">
                {topic.author?.username?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <Link
                href={`/profile/${topic.author?.id}`}
                className="font-medium text-dark-800 dark:text-white hover:text-primary-600"
              >
                {topic.author?.username}
              </Link>
              <div className="text-sm text-dark-500">
                {dayjs(topic.createdAt).format('YYYY-MM-DD HH:mm')}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-dark-500">
            <span>{topic.views} 浏览</span>
            <span>{topic.replyCount} 回复</span>
          </div>
        </div>

        <div className="prose dark:prose-invert max-w-none mb-6">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {topic.content}
          </ReactMarkdown>
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-dark-200">
          <button
            onClick={handleLike}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition ${
              topic.likedBy?.includes(user?.id)
                ? 'bg-red-100 text-red-600'
                : 'bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-300 hover:bg-red-100 hover:text-red-600'
            }`}
          >
            <span>👍</span>
            <span>{topic.likes}</span>
          </button>

          {isAuthenticated &&
            (user?.id === topic.author?.id || user?.role === 'admin') && (
              <div className="flex items-center space-x-2">
                <Link
                  href={`/topics/${topic._id}/edit`}
                  className="px-4 py-2 text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg transition"
                >
                  编辑
                </Link>
                <button
                  onClick={async () => {
                    if (confirm('确定删除此话题？')) {
                      await topicsAPI.delete(params.id);
                      toast.success('已删除');
                      router.push('/');
                    }
                  }}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                  删除
                </button>
              </div>
            )}
        </div>
      </article>

      {/* 回复列表 */}
      <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6 mb-6">
        <h2 className="text-xl font-bold text-dark-800 dark:text-white mb-4">
          回复 ({replies.length})
        </h2>

        {replies.length === 0 ? (
          <p className="text-dark-500 text-center py-8">暂无回复</p>
        ) : (
          <div className="space-y-4">
            {replies.map((reply) => (
              <div
                key={reply._id}
                className="p-4 rounded-lg border border-dark-200"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    {reply.author?.avatar ? (
                      <img
                        src={reply.author.avatar}
                        alt={reply.author.username}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-medium">
                        {reply.author?.username?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium text-dark-800 dark:text-white">
                      {reply.author?.username}
                    </span>
                    <span className="text-sm text-dark-500">
                      {dayjs(reply.createdAt).fromNow()}
                    </span>
                  </div>
                </div>
                <p className="text-dark-700 dark:text-dark-300">{reply.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 回复表单 */}
      <div className="bg-white dark:bg-dark-800 rounded-lg shadow-sm border border-dark-200 p-6">
        <h3 className="text-lg font-bold text-dark-800 dark:text-white mb-4">
          发表回复
        </h3>
        <form onSubmit={handleSubmitReply}>
          <textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="写下你的回复..."
            rows={5}
            className="w-full px-4 py-3 rounded-lg border border-dark-300 dark:border-dark-600 bg-white dark:bg-dark-700 text-dark-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition resize-none"
          />
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting || !replyContent.trim()}
              className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '提交中...' : '发表回复'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
