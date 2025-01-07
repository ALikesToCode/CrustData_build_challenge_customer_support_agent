'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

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
  // Add custom styling for other elements
  table({ children }) {
    return (
      <div className="my-6 w-full overflow-x-auto">
        <table className="w-full border-collapse border border-slate-200 dark:border-slate-700">
          {children}
        </table>
      </div>
    );
  },
  th({ children }) {
    return (
      <th className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-left">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="border border-slate-200 dark:border-slate-700 px-4 py-2">
        {children}
      </td>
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

interface CreateDocData {
  title: string;
  content: string;
}

export default function ManageDocsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Doc | null>(null);
  const [createDocData, setCreateDocData] = useState<CreateDocData>({
    title: '',
    content: '',
  });
  const [processingDocs, setProcessingDocs] = useState<Set<string>>(new Set());
  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    if (status === 'unauthenticated' || (session?.user && !(session.user as any).isAdmin)) {
      router.push('/');
      return;
    }

    const fetchDocs = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/api/docs');

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        setDocs(data.sections.sort((a: Doc, b: Doc) => a.order - b.order));
      } catch (err) {
        console.error('Error fetching docs:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch docs');
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && (session.user as any).isAdmin) {
      fetchDocs();
    }
  }, [session, status, router]);

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingDoc) return;

    try {
      setIsCreatingDoc(true);
      setError(null);
      const response = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createDocData,
          order: docs.length,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create document');
      }

      const newDoc = await response.json();
      setDocs([...docs, newDoc]);
      setIsCreateModalOpen(false);
      setCreateDocData({ title: '', content: '' });
    } catch (err) {
      console.error('Error creating document:', err);
      setError(err instanceof Error ? err.message : 'Failed to create document');
    } finally {
      setIsCreatingDoc(false);
    }
  };

  const handleUpdateDoc = async (docId: string, data: { title: string; content: string }) => {
    if (processingDocs.has(docId)) return;

    try {
      setProcessingDocs(prev => new Set(prev).add(docId));
      setError(null);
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
      
      // Update the selected doc and form data
      setSelectedDoc(updatedDoc);
      setCreateDocData({
        title: updatedDoc.title,
        content: updatedDoc.content,
      });
      setIsEditModalOpen(true);
    } catch (err) {
      console.error('Error updating document:', err);
      setError(err instanceof Error ? err.message : 'Failed to update document');
    } finally {
      setProcessingDocs(prev => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (processingDocs.has(docId)) return;
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      setProcessingDocs(prev => new Set(prev).add(docId));
      setError(null);
      const response = await fetch(`/api/docs/${docId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete document');
      }

      setDocs(docs.filter(doc => doc.id !== docId));
    } catch (err) {
      console.error('Error deleting document:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    } finally {
      setProcessingDocs(prev => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  const handleDragEnd = async (result: any) => {
    if (!result.destination) return;

    const items = Array.from(docs);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update order in state
    const updatedDocs = items.map((doc, index) => ({
      ...doc,
      order: index,
    }));
    setDocs(updatedDocs);

    // Update order in database
    try {
      const response = await fetch('/api/docs/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orders: updatedDocs.map(doc => ({
            id: doc.id,
            order: doc.order,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update document order');
      }
    } catch (err) {
      console.error('Error updating document order:', err);
      setError('Failed to update document order');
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
                    setIsCreateModalOpen(true);
                  }}
                  className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  disabled={isCreatingDoc}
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
                    setIsEditModalOpen(true);
                    setPreviewMode('edit');
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                    selectedDoc?.id === doc.id ? 'bg-slate-50 dark:bg-slate-800' : ''
                  }`}
                >
                  <div className="text-sm font-medium text-slate-900 dark:text-white">{doc.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Last modified: {new Date(doc.updated_at).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Content - Editor/Preview */}
          <div className="flex-1 bg-white dark:bg-slate-900 flex flex-col overflow-hidden">
            {selectedDoc || isCreateModalOpen ? (
              <>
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
                        onClick={() => {
                          if (selectedDoc) {
                            handleUpdateDoc(selectedDoc.id, {
                              title: createDocData.title || selectedDoc.title,
                              content: createDocData.content || selectedDoc.content,
                            });
                          } else {
                            handleCreateDoc();
                          }
                        }}
                        disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id)) || 
                          (selectedDoc && createDocData.title === selectedDoc.title && createDocData.content === selectedDoc.content)}
                        className={`inline-flex items-center px-4 py-2 text-sm font-semibold text-white rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                          selectedDoc && createDocData.title === selectedDoc.title && createDocData.content === selectedDoc.content
                            ? 'bg-slate-400 hover:bg-slate-500'
                            : 'bg-primary-600 hover:bg-primary-500'
                        }`}
                      >
                        {isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id)) ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            {selectedDoc ? 'Saving...' : 'Creating...'}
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
                        value={createDocData.content}
                        onChange={(e) => setCreateDocData({ ...createDocData, content: e.target.value })}
                        placeholder="Write your documentation in Markdown..."
                        className="w-full h-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-mono text-sm focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  ) : (
                    <div className="h-full p-6 overflow-y-auto">
                      <div className="prose dark:prose-invert max-w-none bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm, remarkMath]}
                          rehypePlugins={[rehypeRaw, rehypeSanitize, rehypeKatex]}
                          components={{
                            ...components,
                            p: ({children}) => <p className="my-4 text-slate-800 dark:text-slate-200">{children}</p>,
                            h1: ({children}) => <h1 className="text-3xl font-bold mt-6 mb-4 text-slate-900 dark:text-white">{children}</h1>,
                            h2: ({children}) => <h2 className="text-2xl font-semibold mt-5 mb-3 text-slate-900 dark:text-white">{children}</h2>,
                            h3: ({children}) => <h3 className="text-xl font-semibold mt-4 mb-3 text-slate-900 dark:text-white">{children}</h3>,
                            ul: ({children}) => <ul className="list-disc pl-6 my-4 text-slate-800 dark:text-slate-200">{children}</ul>,
                            ol: ({children}) => <ol className="list-decimal pl-6 my-4 text-slate-800 dark:text-slate-200">{children}</ol>,
                            li: ({children}) => <li className="my-1 text-slate-800 dark:text-slate-200">{children}</li>,
                            blockquote: ({children}) => (
                              <blockquote className="border-l-4 border-slate-300 dark:border-slate-600 pl-4 py-1 my-4 italic text-slate-700 dark:text-slate-300">
                                {children}
                              </blockquote>
                            ),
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
                            img: ({src, alt}) => (
                              <img 
                                src={src} 
                                alt={alt} 
                                className="rounded-lg shadow-md my-4 max-w-full h-auto"
                              />
                            ),
                            ...components
                          }}
                        >
                          {createDocData.content || '*No content yet. Start writing in the editor.*'}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 