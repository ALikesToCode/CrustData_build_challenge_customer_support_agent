'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import Navbar from '@/components/Navbar';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Components } from 'react-markdown';

// Import languages
import bash from 'react-syntax-highlighter/dist/cjs/languages/prism/bash';
import python from 'react-syntax-highlighter/dist/cjs/languages/prism/python';
import javascript from 'react-syntax-highlighter/dist/cjs/languages/prism/javascript';
import typescript from 'react-syntax-highlighter/dist/cjs/languages/prism/typescript';
import json from 'react-syntax-highlighter/dist/cjs/languages/prism/json';
import yaml from 'react-syntax-highlighter/dist/cjs/languages/prism/yaml';
import markdown from 'react-syntax-highlighter/dist/cjs/languages/prism/markdown';

// Register languages
SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('yaml', yaml);
SyntaxHighlighter.registerLanguage('markdown', markdown);

interface DocSection {
  id: string;
  title: string;
  content: string;
}

// Custom components for ReactMarkdown
const components: Components = {
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    const isInline = !match;

    return isInline ? (
      <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-300 text-sm" {...props}>
        {children}
      </code>
    ) : (
      <div className="relative rounded-lg overflow-hidden my-4">
        <div className="absolute top-0 right-0 px-4 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-800 rounded-bl-lg">
          {language}
        </div>
        <SyntaxHighlighter
          style={oneDark}
          language={language}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: '2rem 1rem 1rem',
            backgroundColor: '#1e293b', // slate-800
            borderRadius: '0.5rem',
          }}
          codeTagProps={{
            style: {
              fontSize: '0.875rem',
              lineHeight: '1.5rem',
            }
          }}
          wrapLongLines={true}
        >
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      </div>
    );
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto my-6 rounded-lg border border-slate-200 dark:border-slate-700">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
          {children}
        </table>
      </div>
    );
  },
  thead({ children }) {
    return (
      <thead className="bg-slate-50 dark:bg-slate-800/50">
        {children}
      </thead>
    );
  },
  th({ children }) {
    return (
      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-300">
        {children}
      </td>
    );
  },
  a({ href, children }) {
    return (
      <a
        href={href}
        className="text-primary-600 dark:text-primary-400 hover:underline"
        target={href?.startsWith('http') ? '_blank' : undefined}
        rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
      >
        {children}
      </a>
    );
  }
};

export default function DocsPage() {
  const [sections, setSections] = useState<DocSection[]>([]);
  const [currentSection, setCurrentSection] = useState<string>('index');
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const response = await fetch('/api/docs');
        if (!response.ok) throw new Error('Failed to fetch documentation');
        const data = await response.json();
        setSections(data.sections);
        setCurrentSection(data.sections[0]?.id || 'index');
      } catch (error) {
        console.error('Error fetching docs:', error);
        setSections([{
          id: 'error',
          title: 'Error',
          content: 'Failed to load documentation. Please try again later.'
        }]);
      } finally {
        setIsLoading(false);
      }
    };

    if (mounted) {
      fetchDocs();
    }
  }, [mounted]);

  const currentContent = sections.find(s => s.id === currentSection);

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navbar />
      <div className="w-full px-2 sm:px-4 pt-14">
        <div className="flex flex-col lg:flex-row gap-2 py-2">
          {/* Sidebar Navigation */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="sticky top-16 lg:h-[calc(100vh-4rem)] overflow-y-auto">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-2 lg:p-4">
                <h2 className="text-base lg:text-lg font-semibold text-slate-900 dark:text-white mb-2 lg:mb-4">
                  Documentation
                </h2>
                <nav className="space-y-1">
                  {sections.map(section => (
                    <button
                      key={section.id}
                      onClick={() => setCurrentSection(section.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-md text-sm font-medium transition-colors
                        ${currentSection === section.id
                          ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                    >
                      {section.title}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0 w-full">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg">
              <div className="max-w-none prose dark:prose-invert px-3 py-4 lg:px-6 lg:py-6
                prose-headings:scroll-mt-16
                prose-h1:text-xl lg:prose-h1:text-2xl prose-h1:font-bold prose-h1:mb-4
                prose-h2:text-lg lg:prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-6 prose-h2:mb-3
                prose-h3:text-base lg:prose-h3:text-lg prose-h3:font-semibold prose-h3:mt-4 prose-h3:mb-2
                prose-p:text-sm lg:prose-p:text-base prose-p:text-slate-600 prose-p:dark:text-slate-300
                prose-a:text-primary-600 prose-a:dark:text-primary-400 prose-a:no-underline hover:prose-a:underline
                prose-strong:text-slate-900 prose-strong:dark:text-white
                prose-ul:my-2 lg:prose-ul:my-4 prose-ul:list-disc prose-ul:pl-4 lg:prose-ul:pl-6
                prose-ol:my-2 lg:prose-ol:my-4 prose-ol:list-decimal prose-ol:pl-4 lg:prose-ol:pl-6
                prose-li:text-sm lg:prose-li:text-base prose-li:text-slate-600 prose-li:dark:text-slate-300
                prose-pre:bg-transparent prose-pre:p-0 prose-pre:m-0
                prose-code:text-sm prose-code:text-slate-900 prose-code:dark:text-slate-300
                prose-code:before:content-none prose-code:after:content-none
                [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
              >
                {isLoading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6"></div>
                  </div>
                ) : (
                  <ReactMarkdown components={{
                    ...components,
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';
                      const isInline = !match;

                      return isInline ? (
                        <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-300 text-sm" {...props}>
                          {children}
                        </code>
                      ) : (
                        <div className="relative rounded-lg overflow-hidden my-3 -mx-3 lg:mx-0">
                          <div className="absolute top-0 right-0 px-3 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-800 rounded-bl-lg">
                            {language}
                          </div>
                          <SyntaxHighlighter
                            style={oneDark}
                            language={language}
                            PreTag="div"
                            customStyle={{
                              margin: 0,
                              padding: '2rem 0.75rem 0.75rem',
                              backgroundColor: '#1e293b',
                              borderRadius: '0.5rem',
                              fontSize: '0.875rem',
                              lineHeight: 1.5,
                            }}
                            wrapLongLines={true}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        </div>
                      );
                    },
                    table({ children }) {
                      return (
                        <div className="overflow-x-auto my-3 -mx-3 lg:mx-0">
                          <div className="inline-block min-w-full align-middle">
                            <div className="overflow-hidden border border-slate-200 dark:border-slate-700 rounded-lg">
                              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                                {children}
                              </table>
                            </div>
                          </div>
                        </div>
                      );
                    },
                    thead({ children }) {
                      return (
                        <thead className="bg-slate-50 dark:bg-slate-800/50">
                          {children}
                        </thead>
                      );
                    },
                    th({ children }) {
                      return (
                        <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {children}
                        </th>
                      );
                    },
                    td({ children }) {
                      return (
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-900 dark:text-slate-300">
                          {children}
                        </td>
                      );
                    }
                  }}>
                    {currentContent?.content || ''}
                  </ReactMarkdown>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
} 