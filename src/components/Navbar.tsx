'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import LoginModal from '@/components/LoginModal';

const ALLOW_SIGNUP = false; // This would typically come from env

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const { setTheme, resolvedTheme } = useTheme();
  
  // Group all useState hooks together
  const [mounted, setMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showSignupInfo, setShowSignupInfo] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const userMenu = document.getElementById('user-menu');
      if (userMenu && !userMenu.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const isActive = (path: string) => pathname === path;

  if (!mounted) {
    return null;
  }

  return (
    <>
      <nav className="bg-white dark:bg-slate-800 shadow-md fixed top-0 left-0 right-0 z-50">
        <div className="w-full px-2 sm:px-4">
          {/* Desktop and Mobile Header */}
          <div className="relative flex items-center justify-between h-14">
            {/* Logo */}
            <div className="flex items-center">
              <Link href="/" className="text-lg font-bold text-primary-600 dark:text-primary-400">
                CrustData
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden sm:flex sm:items-center sm:space-x-2">
              <Link
                href="/"
                className={`px-2 py-2 text-sm font-medium rounded-md ${
                  isActive('/') 
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                Home
              </Link>
              <Link
                href="/chat"
                className={`px-2 py-2 text-sm font-medium rounded-md ${
                  isActive('/chat')
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                Chat
              </Link>
              <Link
                href="/docs"
                className={`px-2 py-2 text-sm font-medium rounded-md ${
                  pathname.startsWith('/docs') && !pathname.startsWith('/docs/manage')
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                Docs
              </Link>
              {user?.isAdmin && (
                <>
                  <Link
                    href="/docs/manage"
                    className={`px-2 py-2 text-sm font-medium rounded-md ${
                      pathname === '/docs/manage'
                        ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    Manage Docs
                  </Link>
                  <Link
                    href="/users/manage"
                    className={`px-2 py-2 text-sm font-medium rounded-md ${
                      pathname === '/users/manage'
                        ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    Manage Users
                  </Link>
                </>
              )}
            </div>

            {/* Right side buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={toggleTheme}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md"
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              >
                {resolvedTheme === 'dark' ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>

              {/* Mobile menu button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="sm:hidden p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                  </svg>
                )}
              </button>

              <div className="hidden sm:block relative">
                {user ? (
                  <div className="relative" id="user-menu">
                    <button
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      className="flex items-center gap-2 px-2 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-md"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-700 dark:text-primary-300">
                        {user?.email ? user.email.charAt(0).toUpperCase() : '?'}
                      </div>
                      <div className="text-left">
                        <div className="font-medium truncate max-w-[150px]">{user?.email || 'Anonymous'}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {user.isAdmin ? 'Administrator' : 'User'}
                        </div>
                      </div>
                      <svg className="w-5 h-5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                    {showUserMenu && (
                      <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1">
                        {user.isAdmin && (
                          <>
                            <Link
                              href="/docs/manage"
                              className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                              onClick={() => setShowUserMenu(false)}
                            >
                              Manage Documentation
                            </Link>
                            <Link
                              href="/users/manage"
                              className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                              onClick={() => setShowUserMenu(false)}
                            >
                              Manage Users
                            </Link>
                            <div className="border-t border-slate-200 dark:border-slate-700 my-1" />
                          </>
                        )}
                        <button
                          onClick={() => {
                            logout();
                            setShowUserMenu(false);
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                        >
                          Sign out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative flex items-center gap-2">
                    <button
                      onClick={() => setIsLoginModalOpen(true)}
                      className="px-2 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 rounded-md"
                    >
                      Login
                    </button>
                    {!ALLOW_SIGNUP && (
                      <button
                        onMouseEnter={() => setShowSignupInfo(true)}
                        onMouseLeave={() => setShowSignupInfo(false)}
                        className="p-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        {showSignupInfo && (
                          <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 p-4 text-left">
                            <h3 className="text-sm font-medium text-slate-900 dark:text-white">
                              Signups are currently disabled
                            </h3>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                              Please contact your administrator to create an account. Once your account is created, you can sign in here.
                            </p>
                          </div>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Navigation Menu */}
          <div className={`${isMenuOpen ? 'block' : 'hidden'} sm:hidden py-1 border-t border-slate-200 dark:border-slate-700`}>
            <div className="space-y-1">
              {user && (
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-700 dark:text-primary-300">
                      {user?.email ? user.email.charAt(0).toUpperCase() : '?'}
                    </div>
                    <div>
                      <div className="font-medium text-sm text-slate-900 dark:text-white truncate max-w-[200px]">
                        {user?.email || 'Anonymous'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {user.isAdmin ? 'Administrator' : 'User'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <Link
                href="/"
                className={`block px-3 py-2 text-sm font-medium rounded-md ${
                  isActive('/') 
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/chat"
                className={`block px-3 py-2 text-sm font-medium rounded-md ${
                  isActive('/chat')
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                Chat
              </Link>
              <Link
                href="/docs"
                className={`block px-3 py-2 text-sm font-medium rounded-md ${
                  pathname.startsWith('/docs')
                    ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                Docs
              </Link>
              {user?.isAdmin && (
                <>
                  <Link
                    href="/docs/manage"
                    className="block px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-md"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Manage Documentation
                  </Link>
                  <Link
                    href="/users/manage"
                    className="block px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-md"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Manage Users
                  </Link>
                </>
              )}
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-md"
                >
                  Sign out
                </button>
              ) : (
                <div className="px-3 py-2">
                  <button
                    onClick={() => {
                      setIsLoginModalOpen(true);
                      setIsMenuOpen(false);
                    }}
                    className="block w-full text-left text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-md px-3 py-2"
                  >
                    Login
                  </button>
                  {!ALLOW_SIGNUP && (
                    <div className="mt-2 text-sm text-slate-500 dark:text-slate-400 px-3">
                      <p className="font-medium">Signups are currently disabled</p>
                      <p className="mt-1">Contact administrator for account creation</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Login Modal */}
      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </>
  );
} 