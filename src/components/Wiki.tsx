'use client';

import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import SyntaxHighlighter from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Components, ExtraProps } from 'react-markdown';
import { ComponentProps } from 'react';
import { JSX } from 'react';

interface WikiProps {
  className?: string;
}

interface DocPage {
  title: string;
  path: string;
  filename: string;
}

type ComponentType = 'code' | 'a' | 'table';

type BaseMarkdownProps<T extends ComponentType> = Omit<ComponentProps<T>, 'ref'> & {
  children?: React.ReactNode;
  className?: string;
};

type MarkdownProps<T extends ComponentType> = BaseMarkdownProps<T> & {
  inline?: T extends 'code' ? boolean : never;
  className?: string;
  node?: unknown;
};

export const Wiki: React.FC<WikiProps> = ({ className = '' }) => {
  const [pages, setPages] = useState<DocPage[]>([]);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const page = pathname.split('/').pop() || 'index';

  useEffect(() => {
    const fetchPages = async () => {
      try {
        const response = await fetch('/api/docs');
        if (!response.ok) throw new Error('Failed to load documentation list');
        const data = await response.json();
        setPages(data.pages);
      } catch (error) {
        console.error('Error loading documentation list:', error);
      }
    };

    fetchPages();
  }, []);

  useEffect(() => {
    const fetchDocumentation = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/docs/${page}`);
        if (!response.ok) throw new Error('Failed to load documentation');
        const text = await response.text();
        setContent(text);
        setEditContent(text);
      } catch (error) {
        console.error('Error loading documentation:', error);
        setContent('# Error\nFailed to load documentation. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (page) {
      fetchDocumentation();
    }
  }, [page]);

  const handleSave = async () => {
    try {
      const response = await fetch(`/api/docs/${page}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'text/markdown',
        },
        body: editContent,
      });

      if (!response.ok) throw new Error('Failed to save documentation');
      setContent(editContent);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving documentation:', error);
      alert('Failed to save changes. Please try again.');
    }
  };

  const components: Partial<Components> = {
    code: function Code({ inline, className, children, ...rest }: MarkdownProps<'code'>) {
      const match = /language-(\w+)/.exec(className || '');
      return !inline && match ? (
        <SyntaxHighlighter
          // @ts-expect-error style prop type mismatch in SyntaxHighlighter
          style={oneDark}
          language={match[1]}
          PreTag="div"
          {...rest}
        >
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      ) : (
        <code className={className} {...rest}>
          {children}
        </code>
      );
    },
    a: function Link({ href, children, ...rest }: MarkdownProps<'a'>) {
      return (
        <Link href={href || '#'} {...rest}>
          {children}
        </Link>
      );
    },
    table: function Table({ children, ...rest }: MarkdownProps<'table'>) {
      return (
        <div className="overflow-x-auto">
          <table {...rest}>{children}</table>
        </div>
      );
    }
  };

  return (
    <div className={`flex flex-row gap-4 p-4 ${className}`}>
      {/* Sidebar Navigation */}
      <nav className="w-64 flex-shrink-0 bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-4 text-slate-900 dark:text-slate-100">Documentation</h2>
        <ul className="space-y-2">
          {pages.map((docPage) => (
            <li key={docPage.path}>
              <Link 
                href={docPage.path}
                className={`block p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700
                  ${pathname === docPage.path ? 'bg-slate-200 dark:bg-slate-700' : ''}`}
              >
                {docPage.title}
              </Link>
            </li>
          ))}
        </ul>
        {user?.isAdmin && (
          <div className="mt-4 space-y-2">
            <button
              onClick={() => router.push('/docs/new')}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Create New Page
            </button>
          </div>
        )}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            Need help understanding the documentation?
          </p>
          <Link
            href="/chat"
            className="mt-2 inline-block text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Ask our Chat Assistant →
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow bg-white dark:bg-slate-800 rounded-lg p-6">
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6"></div>
          </div>
        ) : isEditing ? (
          <div className="space-y-4">
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 rounded-md"
              >
                Save Changes
              </button>
            </div>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full h-[calc(100vh-300px)] p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        ) : (
          <div className="prose dark:prose-invert max-w-none">
            {user?.isAdmin && (
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600"
                >
                  Edit Page
                </button>
              </div>
            )}
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw, rehypeSanitize]}
              components={components}
            >
              {content}
            </ReactMarkdown>
          </div>
        )}
      </main>
    </div>
  );
}; 