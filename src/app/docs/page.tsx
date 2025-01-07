'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

// Import languages for syntax highlighting
import typescript from 'react-syntax-highlighter/dist/cjs/languages/prism/typescript';
import javascript from 'react-syntax-highlighter/dist/cjs/languages/prism/javascript';
import python from 'react-syntax-highlighter/dist/cjs/languages/prism/python';
import bash from 'react-syntax-highlighter/dist/cjs/languages/prism/bash';
import json from 'react-syntax-highlighter/dist/cjs/languages/prism/json';

// Register languages
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('json', json);

// Custom components for ReactMarkdown
const components = {
  code({ node, inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    
    return !inline && match ? (
      <SyntaxHighlighter
        style={oneDark}
        language={language}
        PreTag="div"
        {...props}
        customStyle={{
          margin: '1.5em 0',
          borderRadius: '0.5rem',
          padding: '1rem',
        }}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 text-[0.9em]" {...props}>
        {children}
      </code>
    );
  },
};

interface Doc {
  id: string;
  title: string;
  content: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export default function DocsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Doc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: session } = useSession();

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/api/docs');
        
        if (!response.ok) {
          throw new Error('Failed to fetch documentation');
        }

        const data = await response.json();
        // Access the sections array from the response and sort it
        const sortedDocs = data.sections.sort((a: Doc, b: Doc) => a.order - b.order);
        setDocs(sortedDocs);
        
        // Select the first doc by default
        if (sortedDocs.length > 0 && !selectedDoc) {
          setSelectedDoc(sortedDocs[0]);
        }
      } catch (err) {
        console.error('Error fetching docs:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch documentation');
      } finally {
        setLoading(false);
      }
    };

    fetchDocs();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 bg-white dark:bg-slate-900 pt-16">
          <div className="h-full flex items-center justify-center">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              <span className="text-slate-900 dark:text-white">Loading documentation...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 bg-white dark:bg-slate-900 pt-16 overflow-hidden">
        {/* Header */}
        <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="sm:flex sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Documentation</h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Learn how to integrate and use our API effectively.
                </p>
              </div>
              {session?.user && (session.user as any).isAdmin && (
                <div className="mt-4 sm:mt-0">
                  <a
                    href="/docs/manage"
                    className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 transition-all duration-200"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                    </svg>
                    Manage Docs
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Split View Layout */}
        <div className="h-[calc(100vh-11rem)] flex">
          {/* Left Sidebar - Document List */}
          <div className="w-80 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-y-auto">
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {docs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                    selectedDoc?.id === doc.id ? 'bg-slate-50 dark:bg-slate-800' : ''
                  }`}
                >
                  <div className="text-sm font-medium text-slate-900 dark:text-white">{doc.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Last updated: {new Date(doc.updated_at).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Content - Documentation */}
          <div className="flex-1 bg-white dark:bg-slate-900 overflow-y-auto">
            {selectedDoc ? (
              <div className="p-8">
                <div className="prose dark:prose-invert max-w-none">
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">{selectedDoc.title}</h1>
                  <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw, rehypeSanitize]}
                      components={{
                        ...components,
                        p: ({children}) => <p className="my-4 text-slate-800 dark:text-slate-200">{children}</p>,
                        h2: ({children}) => <h2 className="text-2xl font-semibold mt-8 mb-4 text-slate-900 dark:text-white">{children}</h2>,
                        h3: ({children}) => <h3 className="text-xl font-semibold mt-6 mb-3 text-slate-900 dark:text-white">{children}</h3>,
                        ul: ({children}) => <ul className="list-disc pl-6 my-4 text-slate-800 dark:text-slate-200">{children}</ul>,
                        ol: ({children}) => <ol className="list-decimal pl-6 my-4 text-slate-800 dark:text-slate-200">{children}</ol>,
                        li: ({children}) => <li className="my-2 text-slate-800 dark:text-slate-200">{children}</li>,
                        a: ({href, children}) => (
                          <a 
                            href={href} 
                            className="text-primary-600 dark:text-primary-400 hover:underline"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {children}
                          </a>
                        ),
                      }}
                    >
                      {selectedDoc.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500 dark:text-slate-400">
                <div className="text-center">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">No documentation selected</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Select a document from the sidebar to start reading
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 