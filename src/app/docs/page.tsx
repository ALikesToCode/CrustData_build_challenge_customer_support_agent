'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import Navbar from '@/components/Navbar';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Components } from 'react-markdown';
import Link from 'next/link';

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
      <code className="px-2 py-1 rounded-md bg-background-secondary text-text-primary text-[0.9em] font-mono border border-border/40" {...props}>
        {children}
      </code>
    ) : (
      <div className="relative rounded-xl overflow-hidden my-6 bg-background-secondary border border-border/40">
        <div className="absolute right-0 top-0 px-4 py-1.5 text-xs font-medium text-text-secondary bg-background-secondary border-l border-b border-border/40 rounded-bl-lg">
          {language}
        </div>
        <SyntaxHighlighter
          style={oneDark}
          language={language}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: '2.5rem 1.5rem 1.5rem',
            backgroundColor: 'var(--background-secondary)',
            borderRadius: '0.75rem',
          }}
          codeTagProps={{
            style: {
              fontSize: '0.9em',
              lineHeight: '1.7',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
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
      <div className="my-8 overflow-x-auto rounded-xl border border-border/40">
        <table className="min-w-full divide-y divide-border/40">
          {children}
        </table>
      </div>
    );
  },
  thead({ children }) {
    return (
      <thead className="bg-background-secondary/50">
        {children}
      </thead>
    );
  },
  th({ children }) {
    return (
      <th className="px-6 py-4 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="px-6 py-4 text-sm text-text-primary border-t border-border/40 whitespace-pre-wrap">
        {children}
      </td>
    );
  },
  a({ href, children }) {
    const isExternal = href?.startsWith('http');
    return (
      <Link
        href={href || '#'}
        className="text-primary-600 hover:text-primary-500 underline decoration-primary-400/30 hover:decoration-primary-400/50 decoration-2 underline-offset-4 transition-colors"
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
      >
        {children}
        {isExternal && (
          <svg className="inline-block ml-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        )}
      </Link>
    );
  },
  p({ children }) {
    return (
      <p className="my-6 leading-7 text-text-primary [&:not(:first-child)]:mt-6">
        {children}
      </p>
    );
  },
  h1({ children }) {
    return (
      <h1 className="mt-2 mb-8 text-4xl font-bold tracking-tight text-text-primary">
        {children}
      </h1>
    );
  },
  h2({ children }) {
    return (
      <h2 className="mt-12 mb-6 text-2xl font-semibold tracking-tight text-text-primary border-b border-border/40 pb-3">
        {children}
      </h2>
    );
  },
  h3({ children }) {
    return (
      <h3 className="mt-8 mb-4 text-xl font-semibold tracking-tight text-text-primary">
        {children}
      </h3>
    );
  },
  ul({ children }) {
    return (
      <ul className="my-6 ml-6 list-disc [&>li]:mt-2 marker:text-primary-500">
        {children}
      </ul>
    );
  },
  ol({ children }) {
    return (
      <ol className="my-6 ml-6 list-decimal [&>li]:mt-2 marker:text-primary-500 marker:font-medium">
        {children}
      </ol>
    );
  },
  li({ children }) {
    return (
      <li className="text-text-primary leading-7">
        {children}
      </li>
    );
  },
  blockquote({ children }) {
    return (
      <blockquote className="mt-6 border-l-4 border-primary-500/40 pl-6 italic text-text-secondary">
        {children}
      </blockquote>
    );
  },
  hr() {
    return <hr className="my-8 border-border/40" />;
  }
};

export default function DocsPage() {
  const [sections, setSections] = useState<DocSection[]>([]);
  const [currentSection, setCurrentSection] = useState<string>('index');
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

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
  const filteredSections = sections.filter(section => 
    section.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background-primary">
      <Navbar />
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-14">
        <div className="max-w-8xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-6 py-6">
            {/* Sidebar Navigation */}
            <aside className="lg:w-64 xl:w-72 flex-shrink-0">
              <div className="sticky top-20">
                <div className="bg-background-primary border border-border rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-border">
                    <h2 className="text-lg font-semibold text-text-primary">
                      Documentation
                    </h2>
                    <div className="mt-2">
                      <input
                        type="text"
                        placeholder="Search documentation..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background-secondary text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                      />
                    </div>
                  </div>
                  <nav className="p-2">
                    <div className="space-y-1">
                      {filteredSections.map(section => (
                        <button
                          key={section.id}
                          onClick={() => setCurrentSection(section.id)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                            currentSection === section.id
                              ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/50 dark:text-primary-400'
                              : 'text-text-primary hover:bg-background-secondary'
                          }`}
                        >
                          {section.title}
                        </button>
                      ))}
                    </div>
                  </nav>
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0">
              <div className="bg-background-primary border border-border rounded-xl shadow-sm overflow-hidden">
                <div className="p-6 lg:p-8">
                  {isLoading ? (
                    <div className="space-y-4 animate-pulse">
                      <div className="h-8 bg-background-secondary rounded-lg w-3/4"></div>
                      <div className="space-y-3">
                        <div className="h-4 bg-background-secondary rounded w-full"></div>
                        <div className="h-4 bg-background-secondary rounded w-5/6"></div>
                        <div className="h-4 bg-background-secondary rounded w-4/6"></div>
                      </div>
                    </div>
                  ) : (
                    <article className="prose prose-slate dark:prose-invert max-w-none
                      prose-headings:scroll-mt-20
                      prose-h1:mt-2 prose-h1:mb-8 prose-h1:text-4xl prose-h1:font-bold prose-h1:tracking-tight
                      prose-h2:mt-12 prose-h2:mb-6 prose-h2:text-2xl prose-h2:font-semibold prose-h2:tracking-tight prose-h2:border-b prose-h2:border-border/40 prose-h2:pb-3
                      prose-h3:mt-8 prose-h3:mb-4 prose-h3:text-xl prose-h3:font-semibold prose-h3:tracking-tight
                      prose-p:my-6 prose-p:leading-7 prose-p:text-text-primary prose-p:[&:not(:first-child)]:mt-6
                      prose-a:no-underline
                      prose-code:px-2 prose-code:py-1 prose-code:rounded-md prose-code:bg-background-secondary prose-code:text-text-primary prose-code:text-[0.9em] prose-code:font-mono prose-code:border prose-code:border-border/40
                      prose-pre:bg-transparent prose-pre:p-0 prose-pre:overflow-hidden
                      prose-img:rounded-xl prose-img:border prose-img:border-border/40
                      prose-hr:my-8 prose-hr:border-border/40
                      prose-ul:my-6 prose-ul:ml-6 prose-ul:list-disc prose-ul:[&>li]:mt-2 prose-ul:marker:text-primary-500
                      prose-ol:my-6 prose-ol:ml-6 prose-ol:list-decimal prose-ol:[&>li]:mt-2 prose-ol:marker:text-primary-500 prose-ol:marker:font-medium
                      prose-li:text-text-primary prose-li:leading-7
                      prose-table:my-8 prose-table:overflow-x-auto prose-table:rounded-xl prose-table:border prose-table:border-border/40
                      prose-thead:bg-background-secondary/50
                      prose-th:px-6 prose-th:py-4 prose-th:text-left prose-th:text-xs prose-th:font-semibold prose-th:text-text-secondary prose-th:uppercase prose-th:tracking-wider
                      prose-td:px-6 prose-td:py-4 prose-td:text-sm prose-td:text-text-primary prose-td:border-t prose-td:border-border/40 prose-td:whitespace-pre-wrap
                      prose-blockquote:mt-6 prose-blockquote:border-l-4 prose-blockquote:border-primary-500/40 prose-blockquote:pl-6 prose-blockquote:italic prose-blockquote:text-text-secondary
                    ">
                      <ReactMarkdown components={components}>
                        {currentContent?.content || ''}
                      </ReactMarkdown>
                    </article>
                  )}
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
} 