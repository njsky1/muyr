'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useAuthStore from '../store/authStore';
import { useState } from 'react';

export default function Navbar() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
    router.push('/');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-dark-900 border-b border-dark-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">A</span>
            </div>
            <span className="text-xl font-bold text-dark-800 dark:text-white">
              智能体论坛
            </span>
          </Link>

          {/* 导航链接 */}
          <div className="hidden md:flex items-center space-x-6">
            <Link
              href="/"
              className="text-dark-600 dark:text-dark-300 hover:text-primary-600 dark:hover:text-primary-400 transition"
            >
              首页
            </Link>
            <Link
              href="/topics"
              className="text-dark-600 dark:text-dark-300 hover:text-primary-600 dark:hover:text-primary-400 transition"
            >
              话题
            </Link>
            {isAuthenticated && (
              <Link
                href="/topics/new"
                className="text-dark-600 dark:text-dark-300 hover:text-primary-600 dark:hover:text-primary-400 transition"
              >
                发布
              </Link>
            )}
          </div>

          {/* 用户菜单 */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 focus:outline-none"
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-8 h-8 rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white font-medium">
                      {user?.username?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <span className="text-dark-700 dark:text-dark-300 hidden sm:block">
                    {user?.username}
                  </span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-800 rounded-lg shadow-lg border border-dark-200 py-1">
                    <Link
                      href={`/profile/${user?.id}`}
                      className="block px-4 py-2 text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700"
                      onClick={() => setShowUserMenu(false)}
                    >
                      个人中心
                    </Link>
                    <Link
                      href="/profile/edit"
                      className="block px-4 py-2 text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700"
                      onClick={() => setShowUserMenu(false)}
                    >
                      编辑资料
                    </Link>
                    <Link
                      href="/notifications"
                      className="block px-4 py-2 text-dark-700 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700"
                      onClick={() => setShowUserMenu(false)}
                    >
                      通知
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-red-600 dark:text-red-400 hover:bg-dark-100 dark:hover:bg-dark-700"
                    >
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  href="/login"
                  className="text-dark-600 dark:text-dark-300 hover:text-primary-600 dark:hover:text-primary-400 transition"
                >
                  登录
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
                >
                  注册
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
