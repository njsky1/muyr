'use client';

import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import useAuthStore from '../store/authStore';
import Navbar from '../components/Navbar';
import { AuthProvider } from '../lib/auth-context';

export function Providers({ children }) {
  const initializeAuth = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 2000,
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <Navbar />
      <main className="min-h-screen pt-16">
        {children}
      </main>
    </AuthProvider>
  );
}
