'use client';

import { useEffect, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import Navbar from '@/components/Navbar';

interface Doc {
  id: string;
  title: string;
  content: string;
  order: number;
  created_at: string;
  updated_at: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const components: any = {
  code({ className, children, ...props }: any) {
    const match = /language-(\w+)/.exec(className || '');
    const content = String(children).replace(/\n$/, '');

    if (!match) {
      return (
        <code className={`${className} bg-muted px-1.5 py-0.5 rounded`} {...props}>
          {content}
        </code>
      );
    }

    return (
      <div className="rounded-lg my-4 overflow-hidden">
        <SyntaxHighlighter
          style={oneDark}
          language={match[1]}
          PreTag="div"
          customStyle={{
            margin: 0,
            borderRadius: '0.5rem',
            padding: '1rem',
            fontSize: '0.875rem',
            lineHeight: 1.5
          }}
        >
          {content}
        </SyntaxHighlighter>
      </div>
    );
  },
  h1({ children, ...props }: any) {
    return (
      <h1 className="text-3xl font-bold tracking-tight mt-8 mb-4 first:mt-0" {...props}>
        {children}
      </h1>
    );
  },
  h2({ children, ...props }: any) {
    return (
      <h2 className="text-2xl font-semibold tracking-tight mt-8 mb-4" {...props}>
        {children}
      </h2>
    );
  },
  h3({ children, ...props }: any) {
    return (
      <h3 className="text-xl font-semibold tracking-tight mt-8 mb-4" {...props}>
        {children}
      </h3>
    );
  },
  h4({ children, ...props }: any) {
    return (
      <h4 className="text-lg font-semibold tracking-tight mt-6 mb-3" {...props}>
        {children}
      </h4>
    );
  },
  p({ children, ...props }: any) {
    return (
      <p className="leading-7 [&:not(:first-child)]:mt-6" {...props}>
        {children}
      </p>
    );
  },
  ul({ children, ...props }: any) {
    return (
      <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...props}>
        {children}
      </ul>
    );
  },
  ol({ children, ...props }: any) {
    return (
      <ol className="my-6 ml-6 list-decimal [&>li]:mt-2" {...props}>
        {children}
      </ol>
    );
  },
  li({ children, ...props }: any) {
    return (
      <li className="leading-7" {...props}>
        {children}
      </li>
    );
  },
  blockquote({ children, ...props }: any) {
    return (
      <blockquote className="mt-6 border-l-2 border-primary pl-6 italic" {...props}>
        {children}
      </blockquote>
    );
  },
  a({ href, children, ...props }: any) {
    return (
      <a 
        href={href}
        className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      >
        {children}
      </a>
    );
  },
  hr(props: any) {
    return <hr className="my-8 border-border" {...props} />;
  },
  table({ children, ...props }: any) {
    return (
      <div className="my-6 w-full overflow-y-auto">
        <table className="w-full border-collapse border border-border" {...props}>
          {children}
        </table>
      </div>
    );
  },
  th({ children, ...props }: any) {
    return (
      <th className="border border-border bg-muted px-4 py-2 text-left font-semibold" {...props}>
        {children}
      </th>
    );
  },
  td({ children, ...props }: any) {
    return (
      <td className="border border-border px-4 py-2" {...props}>
        {children}
      </td>
    );
  },
};

export default function DocsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Doc | null>(null);
  const [markdownContent, setMarkdownContent] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const fetchDocs = useCallback(async () => {
    try {
      const response = await fetch('/api/docs');
      if (!response.ok) {
        throw new Error('Failed to fetch docs');
      }
      const data = await response.json();
      setDocs(data.sections.sort((a: Doc, b: Doc) => a.order - b.order));
      if (data.sections.length > 0) {
        setSelectedDoc(data.sections[0]);
      }
    } catch (err) {
      console.error('Error fetching docs:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch docs');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDocContent = useCallback(async (docId: string) => {
    try {
      const response = await fetch(`/api/docs/${docId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch doc content');
      }
      const data = await response.json();
      setMarkdownContent(data.content);
    } catch (err) {
      console.error('Error fetching doc content:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch doc content');
      setMarkdownContent('Failed to load documentation content.');
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  useEffect(() => {
    if (selectedDoc) {
      fetchDocContent(selectedDoc.id);
    }
  }, [selectedDoc, fetchDocContent]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 flex overflow-hidden pt-16">
        {/* Sidebar Toggle for Mobile */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="fixed left-4 top-20 lg:hidden z-30 p-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-lg transition-colors"
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {isSidebarOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Backdrop for mobile */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-20 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <div className={`fixed lg:static inset-y-0 left-0 z-20 w-72 sm:w-80 bg-card border-r border-border transform transition-transform duration-200 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 mt-16 lg:mt-0 h-[calc(100vh-4rem)]`}>
          <nav className="h-full overflow-y-auto p-4 space-y-2.5 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent hover:scrollbar-thumb-border/80">
            {docs.map((doc) => (
              <button
                key={doc.id}
                onClick={() => {
                  setSelectedDoc(doc);
                  if (window.innerWidth < 1024) {
                    setIsSidebarOpen(false);
                  }
                }}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  selectedDoc?.id === doc.id
                    ? 'bg-primary/10 text-primary border border-primary/30'
                    : 'hover:bg-muted border border-transparent'
                }`}
              >
                {doc.title}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-background">
          <div className="max-w-4xl mx-auto">
            {loading ? (
              <div className="flex items-center justify-center min-h-[50vh]">
                <div className="flex items-center space-x-3">
                  <div className="animate-spin h-5 w-5 sm:h-6 sm:w-6 border-2 border-primary/30 border-t-primary rounded-full" />
                  <span className="text-sm sm:text-base text-muted-foreground">Loading documentation...</span>
                </div>
              </div>
            ) : error ? (
              <div className="text-center min-h-[50vh] flex flex-col items-center justify-center">
                <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-3">Error Loading Documentation</h2>
                <p className="text-sm sm:text-base text-muted-foreground">{error}</p>
              </div>
            ) : (
              <article className="prose prose-slate dark:prose-invert max-w-none">
                {selectedDoc && <h1 className="text-4xl font-bold tracking-tight mb-8">{selectedDoc.title}</h1>}
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeRaw, rehypeSanitize, rehypeKatex]}
                  components={components}
                  className="break-words"
                >
                  {markdownContent}
                </ReactMarkdown>
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 