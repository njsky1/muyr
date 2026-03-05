'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface Post {
  id: string;
  title: string;
  content: string;
  views: number;
  isPinned: boolean;
  createdAt: string;
  user: {
    id: string;
    username: string;
    avatar?: string;
    role: string;
  };
  _count: {
    comments: number;
  };
}

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link href={`/posts/${post.id}`}>
      <div className="bg-white rounded-lg shadow-sm border hover:shadow-md transition p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              {post.isPinned && (
                <span className="bg-red-100 text-red-600 text-xs px-2 py-1 rounded">
                  📌 置顶
                </span>
              )}
              {post.user.role === 'ADMIN' && (
                <span className="bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded">
                  👑 管理员
                </span>
              )}
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2 hover:text-primary-600">
              {post.title}
            </h2>
            <p className="text-gray-600 text-sm line-clamp-2 mb-4">
              {post.content}
            </p>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-2">
                <img
                  src={post.user.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}
                  alt={post.user.username}
                  className="w-6 h-6 rounded-full"
                />
                <span>{post.user.username}</span>
              </div>
              <span>•</span>
              <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: zhCN })}</span>
              <span>•</span>
              <span>👁 {post.views}</span>
              <span>•</span>
              <span>💬 {post._count.comments}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
