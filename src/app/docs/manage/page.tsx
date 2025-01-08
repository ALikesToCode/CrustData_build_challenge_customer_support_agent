'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import Image from 'next/image';
import type { Components, ExtraProps } from 'react-markdown';
import type { HTMLAttributes, ImgHTMLAttributes, ComponentType, ClassAttributes } from 'react';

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

interface CodeComponentProps extends HTMLAttributes<HTMLElement>, ExtraProps {
  inline?: boolean;
  className?: string;
}

interface MarkdownComponentProps extends HTMLAttributes<HTMLElement>, ExtraProps {
  className?: string;
}

type MarkdownImageProps = ClassAttributes<HTMLImageElement> & ImgHTMLAttributes<HTMLImageElement> & ExtraProps;

const MarkdownImage: ComponentType<MarkdownImageProps> = ({ src, alt }) => {
  if (!src) return null;

  return (
    <Image 
      src={src}
      alt={alt || ''}
      width={800}
      height={600}
      className="rounded-lg shadow-md my-4 max-w-full h-auto"
    />
  );
};

const components: Components = {
  code: function Code({ inline, className, children, ...props }: CodeComponentProps) {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    
    return !inline && match ? (
      <SyntaxHighlighter
        // @ts-expect-error - Type mismatch with style is a known issue
        style={oneDark}
        language={language}
        PreTag="div"
        customStyle={{
          margin: '1.5em 0',
          borderRadius: '0.5rem',
          padding: '1rem',
        }}
        {...props}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 text-[0.9em]" {...props}>
        {children}
      </code>
    );
  },
  table: function Table({ children, ...props }: MarkdownComponentProps) {
    return (
      <div className="my-6 w-full overflow-x-auto">
        <table className="w-full border-collapse border border-slate-200 dark:border-slate-700" {...props}>
          {children}
        </table>
      </div>
    );
  },
  th: function TableHeader({ children, ...props }: MarkdownComponentProps) {
    return (
      <th className="border border-slate-200 dark:border-slate-700 px-4 py-2 text-left font-semibold bg-slate-50 dark:bg-slate-800" {...props}>
        {children}
      </th>
    );
  },
  td: function TableCell({ children, ...props }: MarkdownComponentProps) {
    return (
      <td className="border border-slate-200 dark:border-slate-700 px-4 py-2" {...props}>
        {children}
      </td>
    );
  },
  img: MarkdownImage,
};

interface Doc {
  id: string;
  title: string;
  content: string;
  order: number;
  created_at: string;
  updated_at: string;
}

interface CreateDocData {
  title: string;
  content: string;
}

interface SessionUser {
  id: string;
  email: string;
  isAdmin: boolean;
}

export default function ManageDocsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<Doc | null>(null);
  const [createDocData, setCreateDocData] = useState<CreateDocData>({
    title: '',
    content: '',
  });
  const [processingDocs, setProcessingDocs] = useState<Set<string>>(new Set());
  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview'>('edit');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Add effect to clear toast messages
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(null);
      }, 3000); // Messages will disappear after 3 seconds

      return () => clearTimeout(timer);
    }
  }, [error, success]);

  useEffect(() => {
    if (status === 'unauthenticated' || (session?.user && !(session.user as SessionUser).isAdmin)) {
      router.push('/');
      return;
    }

    const fetchDocs = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/docs');

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        setDocs(data.sections.sort((a: Doc, b: Doc) => a.order - b.order));
      } catch (err) {
        console.error('Error fetching docs:', err);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && (session.user as SessionUser).isAdmin) {
      fetchDocs();
    }
  }, [session, status, router]);

  const handleDeleteDoc = async (docId: string) => {
    if (processingDocs.has(docId)) return;

    try {
      setProcessingDocs(prev => new Set(prev).add(docId));
      const response = await fetch(`/api/docs/${docId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete document');
      }

      setDocs(prevDocs => prevDocs.filter(doc => doc.id !== docId));
      if (selectedDoc?.id === docId) {
        setSelectedDoc(null);
        setCreateDocData({ title: '', content: '' });
      }
      setSuccess('Document deleted successfully!');
    } catch (error: unknown) {
      console.error('Error deleting document:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete document');
    } finally {
      setProcessingDocs(prev => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent double submission
    if (isCreatingDoc) return;
    
    // Validate inputs
    if (!createDocData.title.trim()) {
      setError('Title is required');
      return;
    }

    try {
      setError(null);
      setSuccess(null);
      setIsCreatingDoc(true);

      const response = await fetch('/api/docs', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...createDocData,
          order: docs.length,
        }),
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Failed to create document: ${response.status}`);
      }

      // Update the docs list with the new document
      setDocs(prevDocs => [...prevDocs, data]);
      
      // Select the newly created document
      setSelectedDoc(data);
      setCreateDocData({
        title: data.title,
        content: data.content,
      });
      setSuccess('Document created successfully!');
      setPreviewMode('edit');
      
      // Refresh the docs list
      const refreshResponse = await fetch('/api/docs');
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        setDocs(refreshData.sections.sort((a: Doc, b: Doc) => a.order - b.order));
      }
    } catch (error: unknown) {
      console.error('Error creating document:', error);
      setError(error instanceof Error ? error.message : 'Failed to create document');
    } finally {
      setIsCreatingDoc(false);
    }
  };

  const handleUpdateDoc = async (docId: string, data: { title: string; content: string }) => {
    if (processingDocs.has(docId)) return;

    try {
      setProcessingDocs(prev => new Set(prev).add(docId));
      const response = await fetch(`/api/docs/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update document');
      }

      const updatedDoc = await response.json();
      setDocs(docs.map(doc => doc.id === docId ? updatedDoc : doc));
      setSelectedDoc(updatedDoc);
      setCreateDocData({
        title: updatedDoc.title,
        content: updatedDoc.content,
      });
    } catch (err) {
      console.error('Error updating document:', err);
    } finally {
      setProcessingDocs(prev => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 bg-white dark:bg-slate-900 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
          <div className="h-full flex items-center justify-center">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              <span className="text-slate-900 dark:text-white">Loading...</span>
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
        {/* Add error and success messages */}
        {error && (
          <div className="mx-4 mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}
        {success && (
          <div className="mx-4 mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
            {success}
          </div>
        )}
        {/* Header */}
        <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="sm:flex sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Documentation</h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Manage your documentation pages. Create, edit, and organize your content.
                </p>
              </div>
              <div className="mt-4 sm:mt-0">
                <button
                  onClick={() => {
                    setSelectedDoc(null);
                    setCreateDocData({ title: '', content: '' });
                    setPreviewMode('edit');
                    setError(null);
                    setSuccess(null);
                    setIsCreatingDoc(false);
                    // Force editor mode to be visible
                    setTimeout(() => {
                      setCreateDocData({ title: '', content: '' });
                      setPreviewMode('edit');
                    }, 0);
                  }}
                  className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Add document
                </button>
              </div>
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
                  onClick={() => {
                    setSelectedDoc(doc);
                    setCreateDocData({
                      title: doc.title,
                      content: doc.content,
                    });
                    setPreviewMode('edit');
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group ${
                    selectedDoc?.id === doc.id ? 'bg-slate-50 dark:bg-slate-800' : ''
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">{doc.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Last modified: {new Date(doc.updated_at).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm('Are you sure you want to delete this document?')) {
                          handleDeleteDoc(doc.id);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                      </svg>
                    </button>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Content - Editor/Preview */}
          <div className="flex-1 bg-white dark:bg-slate-900 flex flex-col overflow-hidden">
            {(selectedDoc === null && createDocData.title === '' && createDocData.content === '' && previewMode === 'preview') ? (
              <div className="flex-1 flex items-center justify-center text-slate-500 dark:text-slate-400">
                <div className="text-center">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">No document selected</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Select a document from the list or create a new one
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateDoc} className="flex flex-col flex-1">
                {/* Editor Header */}
                <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={createDocData.title}
                      onChange={(e) => setCreateDocData({ ...createDocData, title: e.target.value })}
                      placeholder="Document title"
                      className="text-xl font-semibold bg-transparent border-0 focus:ring-0 text-slate-900 dark:text-white p-0 placeholder-slate-400 dark:placeholder-slate-500 w-full"
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMode(previewMode === 'edit' ? 'preview' : 'edit')}
                        className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        {previewMode === 'edit' ? (
                          <>
                            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Preview
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                            </svg>
                            Edit
                          </>
                        )}
                      </button>
                      <button
                        type={selectedDoc ? 'button' : 'submit'}
                        onClick={selectedDoc ? () => handleUpdateDoc(selectedDoc.id, {
                          title: createDocData.title || selectedDoc.title,
                          content: createDocData.content || selectedDoc.content,
                        }) : undefined}
                        disabled={!!(isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id)) || 
                          (selectedDoc && createDocData.title === selectedDoc.title && createDocData.content === selectedDoc.content))}
                        className={`inline-flex items-center px-4 py-2 text-sm font-semibold text-white rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                          selectedDoc && createDocData.title === selectedDoc.title && createDocData.content === selectedDoc.content
                            ? 'bg-slate-400 hover:bg-slate-500'
                            : 'bg-primary-600 hover:bg-primary-500'
                        }`}
                      >
                        {(selectedDoc && processingDocs.has(selectedDoc.id)) ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Saving...
                          </>
                        ) : isCreatingDoc ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Creating...
                          </>
                        ) : (
                          selectedDoc ? (
                            createDocData.title === selectedDoc.title && createDocData.content === selectedDoc.content
                              ? 'No changes'
                              : 'Save changes'
                          ) : 'Create document'
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Editor/Preview Content */}
                <div className="flex-1 overflow-y-auto">
                  {previewMode === 'edit' ? (
                    <div className="h-full p-6">
                      <textarea
                        name="content"
                        value={createDocData.content}
                        onChange={(e) => setCreateDocData({ ...createDocData, content: e.target.value })}
                        placeholder="Write your documentation in Markdown..."
                        className="w-full h-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-mono text-sm focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  ) : (
                    <div className="flex-1 h-[calc(100vh-12rem)] overflow-hidden">
                      <div className="h-full p-6 overflow-y-auto">
                        <div className="prose dark:prose-invert max-w-none bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeRaw, rehypeSanitize, rehypeKatex]}
                            components={components}
                          >
                            {createDocData.content || '*No content yet. Start writing in the editor.*'}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 