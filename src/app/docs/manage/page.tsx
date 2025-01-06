'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import AdminDocsPage from '@/app/admin/docs/page';
import Navbar from '@/components/Navbar';
import { useSession, signIn } from 'next-auth/react';

export default function DocsManagePage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const { status: sessionStatus } = useSession();

  useEffect(() => {
    if (sessionStatus === 'loading') return;

    if (!isAdmin || sessionStatus !== 'authenticated') {
      signIn(undefined, { callbackUrl: '/docs/manage' });
    }
  }, [isAdmin, sessionStatus]);

  if (sessionStatus === 'loading') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
        <Navbar />
        <div className="flex-1 mt-14 flex items-center justify-center">
          <div className="text-gray-500 dark:text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAdmin || sessionStatus !== 'authenticated') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
        <Navbar />
        <div className="flex-1 mt-14 flex items-center justify-center">
          <div className="text-gray-500 dark:text-gray-400">
            Please sign in to access this page...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
      <Navbar />
      <div className="flex-1 mt-14">
        <div className="h-full max-w-[95%] mx-auto w-full py-4 sm:py-6 lg:max-w-7xl lg:px-8">
          <AdminDocsPage />
        </div>
      </div>
    </div>
  );
} 