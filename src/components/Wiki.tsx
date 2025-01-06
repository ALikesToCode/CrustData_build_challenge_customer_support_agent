import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useRouter } from 'next/router';
import Link from 'next/link';

interface WikiProps {
  className?: string;
}

interface DocPage {
  title: string;
  path: string;
}

const DOCUMENTATION_PAGES: DocPage[] = [
  { title: 'Discovery & Enrichment API', path: '/docs/Discovery_And_Enrichment_API' },
  { title: 'Examples', path: '/docs/examples' },
];

export const Wiki: React.FC<WikiProps> = ({ className = '' }) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { page = 'Discovery_And_Enrichment_API' } = router.query;

  useEffect(() => {
    const fetchDocumentation = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/docs/${page}`);
        if (!response.ok) throw new Error('Failed to load documentation');
        const text = await response.text();
        setContent(text);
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

  return (
    <div className={`flex flex-row gap-4 p-4 ${className}`}>
      {/* Sidebar Navigation */}
      <nav className="w-64 flex-shrink-0 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Documentation</h2>
        <ul className="space-y-2">
          {DOCUMENTATION_PAGES.map((docPage) => (
            <li key={docPage.path}>
              <Link 
                href={docPage.path}
                className={`block p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700
                  ${router.asPath === docPage.path ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
              >
                {docPage.title}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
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
      <main className="flex-grow bg-white dark:bg-gray-900 rounded-lg p-6 prose dark:prose-invert max-w-none">
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
          </div>
        ) : (
          <ReactMarkdown>{content}</ReactMarkdown>
        )}
      </main>
    </div>
  );
}; 