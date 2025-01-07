'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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

  const handleUpdateDoc = async (docId: string, updates: Partial<Doc>) => {
    if (processingDocs.has(docId)) return;

    try {
      setProcessingDocs(prev => new Set(prev).add(docId));
      setError(null);
      const response = await fetch(`/api/docs/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update document');
      }

      const updatedDoc = await response.json();
      setDocs(docs.map(doc => doc.id === docId ? updatedDoc : doc));
      setIsEditModalOpen(false);
      setSelectedDoc(null);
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
        <div className="flex-1 bg-background-primary pt-24 pb-12 px-4 sm:px-6 lg:px-8">
          <div className="h-full flex items-center justify-center">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
              <span className="text-text-primary">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 bg-background-primary pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-background-secondary rounded-xl shadow-sm border border-border p-6 mb-8">
            <div className="sm:flex sm:items-center sm:justify-between">
              <div className="sm:flex-auto">
                <h1 className="text-3xl font-bold tracking-tight text-text-primary">Documentation</h1>
                <p className="mt-3 text-lg text-text-secondary">
                  Manage your documentation pages. Drag and drop to reorder them.
                </p>
              </div>
              <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center rounded-lg bg-primary-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ease-in-out transform hover:scale-105"
                  disabled={isCreatingDoc}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Add document
                </button>
              </div>
            </div>
          </div>

            {error && (
              <div className="mb-8 rounded-lg bg-red-50 dark:bg-red-900/50 p-4 border border-red-200 dark:border-red-800">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                      {error}
                    </h3>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-background-primary rounded-xl shadow-lg border border-border overflow-hidden">
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="docs">
                  {(provided) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                    >
                      <table className="min-w-full divide-y divide-border">
                        <thead>
                          <tr className="bg-background-secondary/50">
                            <th scope="col" className="w-8 py-5 pl-6"></th>
                            <th scope="col" className="py-5 pl-4 pr-3 text-left text-sm font-semibold text-text-primary uppercase tracking-wider">
                              Title
                            </th>
                            <th scope="col" className="px-4 py-5 text-left text-sm font-semibold text-text-primary uppercase tracking-wider">
                              Created At
                            </th>
                            <th scope="col" className="px-4 py-5 text-left text-sm font-semibold text-text-primary uppercase tracking-wider">
                              Last Updated
                            </th>
                            <th scope="col" className="relative py-5 pl-4 pr-6">
                              <span className="sr-only">Actions</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {docs.map((doc, index) => (
                            <Draggable key={doc.id} draggableId={doc.id} index={index}>
                              {(provided) => (
                                <tr
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  className="hover:bg-background-hover/50 transition-colors duration-150"
                                >
                                  <td className="w-8 py-4 pl-6" {...provided.dragHandleProps}>
                                    <div className="flex items-center justify-center w-8 h-8 rounded-md hover:bg-background-hover cursor-move transition-colors">
                                      <svg className="h-5 w-5 text-text-secondary" viewBox="0 0 20 20" fill="currentColor">
                                        <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z" />
                                      </svg>
                                    </div>
                                  </td>
                                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-text-primary">
                                    {doc.title}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-4 text-sm text-text-secondary">
                                    {new Date(doc.created_at).toLocaleDateString()}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-4 text-sm text-text-secondary">
                                    {new Date(doc.updated_at).toLocaleDateString()}
                                  </td>
                                  <td className="relative whitespace-nowrap py-4 pl-4 pr-6 text-right text-sm font-medium">
                                    <div className="flex items-center justify-end space-x-4">
                                      <button
                                        onClick={() => {
                                          setSelectedDoc(doc);
                                          setIsEditModalOpen(true);
                                        }}
                                        className="inline-flex items-center text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        disabled={processingDocs.has(doc.id)}
                                      >
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                                        </svg>
                                        <span className="ml-2">Edit</span>
                                      </button>
                                      <button
                                        onClick={() => handleDeleteDoc(doc.id)}
                                        className="inline-flex items-center text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        disabled={processingDocs.has(doc.id)}
                                      >
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                        </svg>
                                        <span className="ml-2">{processingDocs.has(doc.id) ? 'Processing...' : 'Delete'}</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </div>
        </div>
      </div>

      {/* Create/Edit Document Modal */}
      {(isCreateModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <div className="relative transform overflow-hidden rounded-lg bg-background-primary px-6 pb-6 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-4xl sm:p-8">
              <div className="absolute right-0 top-0 hidden pr-4 pt-4 sm:block">
                <button
                  type="button"
                  className="rounded-md text-text-secondary hover:text-text-primary focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  onClick={() => {
                    if (!isCreatingDoc && !processingDocs.has(selectedDoc?.id || '')) {
                      setIsCreateModalOpen(false);
                      setIsEditModalOpen(false);
                      setSelectedDoc(null);
                      setCreateDocData({ title: '', content: '' });
                      setPreviewMode('edit');
                    }
                  }}
                  disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id))}
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                  <h3 className="text-lg font-semibold leading-6 text-text-primary">
                    {isEditModalOpen ? 'Edit document' : 'Create new document'}
                  </h3>
                  <form onSubmit={isEditModalOpen ? 
                    (e) => {
                      e.preventDefault();
                      if (selectedDoc) {
                        handleUpdateDoc(selectedDoc.id, {
                          title: createDocData.title || selectedDoc.title,
                          content: createDocData.content || selectedDoc.content,
                        });
                      }
                    } : 
                    handleCreateDoc
                  } className="mt-6 space-y-6">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-text-primary">
                        Title
                      </label>
                      <input
                        type="text"
                        name="title"
                        id="title"
                        value={isEditModalOpen ? (createDocData.title || selectedDoc?.title || '') : createDocData.title}
                        onChange={(e) => setCreateDocData({ ...createDocData, title: e.target.value })}
                        className="mt-2 block w-full rounded-md border-border bg-background-secondary px-4 py-2.5 text-text-primary shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        required
                        disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id))}
                      />
                    </div>

                    <div className="min-h-[400px] max-h-[600px] overflow-y-auto">
                      {previewMode === 'edit' ? (
                        <div>
                          <label htmlFor="content" className="block text-sm font-medium text-text-primary">
                            Content (Markdown)
                          </label>
                          <textarea
                            name="content"
                            id="content"
                            value={isEditModalOpen ? (createDocData.content || selectedDoc?.content || '') : createDocData.content}
                            onChange={(e) => setCreateDocData({ ...createDocData, content: e.target.value })}
                            className="mt-2 block w-full rounded-md border-border bg-background-secondary px-4 py-2.5 text-text-primary shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-mono"
                            rows={20}
                            required
                            disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id))}
                          />
                        </div>
                      ) : (
                        <div className="prose prose-sm dark:prose-invert max-w-none p-6 bg-background-secondary rounded-lg border border-border overflow-y-auto">
                          <div className="mb-2 pb-2 border-b border-border">
                            <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">Preview</span>
                          </div>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            className="prose-headings:mt-4 prose-headings:first:mt-0 prose-p:my-3 prose-p:leading-relaxed prose-pre:bg-background-primary prose-pre:border prose-pre:border-border prose-code:text-primary-600 dark:prose-code:text-primary-400 prose-code:before:content-none prose-code:after:content-none"
                          >
                            {isEditModalOpen ? (createDocData.content || selectedDoc?.content || '') : createDocData.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end space-x-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('edit')}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                          previewMode === 'edit'
                            ? 'bg-primary-600 text-white'
                            : 'bg-background-secondary text-text-primary hover:bg-background-hover'
                        }`}
                      >
                        <svg className="w-4 h-4 inline-block mr-1" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                        </svg>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('preview')}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                          previewMode === 'preview'
                            ? 'bg-primary-600 text-white'
                            : 'bg-background-secondary text-text-primary hover:bg-background-hover'
                        }`}
                      >
                        <svg className="w-4 h-4 inline-block mr-1" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Preview
                      </button>
                    </div>

                    <div className="mt-6 sm:mt-6 sm:flex sm:flex-row-reverse">
                      <button
                        type="submit"
                        className="inline-flex w-full justify-center items-center rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 sm:ml-3 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id))}
                      >
                        {isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id)) ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            {isEditModalOpen ? 'Saving...' : 'Creating...'}
                          </>
                        ) : (
                          isEditModalOpen ? 'Save changes' : 'Create'
                        )}
                      </button>
                      <button
                        type="button"
                        className="mt-3 inline-flex w-full justify-center rounded-md bg-background-secondary px-4 py-2.5 text-sm font-semibold text-text-primary shadow-sm ring-1 ring-inset ring-border hover:bg-background-hover sm:mt-0 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        onClick={() => {
                          if (!isCreatingDoc && !processingDocs.has(selectedDoc?.id || '')) {
                            setIsCreateModalOpen(false);
                            setIsEditModalOpen(false);
                            setSelectedDoc(null);
                            setCreateDocData({ title: '', content: '' });
                            setPreviewMode('edit');
                          }
                        }}
                        disabled={isCreatingDoc || (selectedDoc && processingDocs.has(selectedDoc.id))}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 