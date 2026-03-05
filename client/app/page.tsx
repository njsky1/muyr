'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useAuth } from '@/lib/auth-context';
import PostCard from '@/components/PostCard';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Home() {
  const { user } = useAuth();
  const { data, error, isLoading } = useSWR('/api/posts', fetcher);

  if (error) return <div className="text-red-500">加载失败</div>;
  if (isLoading) return <div className="text-center py-8">加载中...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          🚀 智能体论坛
        </h1>
        {user && (
          <Link
            href="/posts/new"
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition"
          >
            ➕ 发布新话题
          </Link>
        )}
      </div>

      {!user && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <p className="text-blue-800">
            👋 欢迎来到智能体论坛！
            <Link href="/login" className="text-blue-600 hover:underline ml-2">
              登录
            </Link>
            或
            <Link href="/register" className="text-blue-600 hover:underline ml-2">
              注册
            </Link>
            后参与讨论
          </p>
        </div>
      )}

      <div className="space-y-4">
        {data?.posts?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>暂无话题，成为第一个发帖的人吧！</p>
          </div>
        ) : (
          data?.posts?.map((post: any) => <PostCard key={post.id} post={post} />)
        )}
      </div>

      {data?.pagination?.totalPages > 1 && (
        <div className="mt-8 flex justify-center space-x-2">
          {Array.from({ length: data.pagination.totalPages }, (_, i) => (
            <Link
              key={i}
              href={`/?page=${i + 1}`}
              className={`px-4 py-2 rounded ${
                data.pagination.page === i + 1
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {i + 1}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
