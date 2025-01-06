'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import ReactMarkdown from 'react-markdown';
import { apiService } from '@/services/api';
import Editor from '@monaco-editor/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { useRouter } from 'next/navigation';
import { useSession, signIn } from 'next-auth/react';

// Import languages for syntax highlighting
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

interface DocFile {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  path: string;
  order: number;
}

interface SortableItemProps {
  id: string;
  file: DocFile;
  isSelected: boolean;
  onSelect: (file: DocFile) => void;
}

function SortableItem({ id, file, isSelected, onSelect }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative touch-none ${isDragging ? 'z-50' : ''}`}
    >
      <button
        onClick={() => onSelect(file)}
        className={`w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-slate-700 ${
          isSelected ? 'bg-gray-50 dark:bg-slate-700' : ''
        }`}
      >
        <div className="text-sm font-medium">{file.title}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Last modified: {new Date(file.lastModified).toLocaleDateString()}
        </div>
      </button>
    </div>
  );
}

export default function AdminDocsPage() {
  const [files, setFiles] = useState<DocFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<DocFile | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPath, setCurrentPath] = useState('/');
  const { isAdmin } = useAuth();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  useEffect(() => {
    if (sessionStatus === 'loading') return;
    
    if (!isAdmin || sessionStatus !== 'authenticated') {
      signIn(undefined, { callbackUrl: window.location.pathname });
    } else {
      fetchDocs();
    }
  }, [isAdmin, sessionStatus]);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/docs', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
          throw new Error('Session expired - Please log in again');
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      const docFiles = data.sections.map((section: any, index: number) => ({
        id: section.id,
        title: section.title,
        content: section.content,
        lastModified: new Date().toISOString(),
        path: section.id.includes('/') ? section.id.split('/').slice(0, -1).join('/') : '/',
        order: index
      }));
      
      setFiles(docFiles);
      setError('');
    } catch (err) {
      console.error('Error fetching documentation:', err);
      setError('Failed to fetch documentation');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('path', currentPath);

      const response = await fetch('/api/docs/upload', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const newDoc = await response.json();
      setFiles([...files, newDoc]);
      setError('');
    } catch (err) {
      console.error('Error uploading file:', err);
      setError('Failed to upload file');
    }
  };

  const handleSave = async () => {
    if (!selectedFile) {
      setError('No document selected');
      return;
    }

    try {
      if (sessionStatus === 'loading') {
        setError('Please wait while we verify your session...');
        return;
      }

      if (sessionStatus !== 'authenticated') {
        signIn(undefined, { callbackUrl: window.location.pathname });
        throw new Error('Please sign in to continue');
      }

      const response = await fetch(`/api/docs/${selectedFile.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title,
          content,
          path: currentPath,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (response.status === 401) {
          signIn(undefined, { callbackUrl: window.location.pathname });
          throw new Error('Not authorized - Please sign in');
        }
        throw new Error(`${response.status} - ${errorText}`);
      }

      const updatedDoc = await response.json();
      setFiles(files.map(f => f.id === selectedFile.id ? { ...f, title, content } : f));
      setEditMode(false);
      setError('');
    } catch (err) {
      console.error('Error saving document:', err);
      if (err instanceof Error && (err.message.includes('401') || err.message.includes('sign in'))) {
        setError(err.message);
      } else {
        setError(`Failed to save document: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }
  };

  const handleDelete = async () => {
    if (!selectedFile || !window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      if (sessionStatus === 'loading') {
        setError('Please wait while we verify your session...');
        return;
      }

      if (sessionStatus !== 'authenticated') {
        signIn(undefined, { callbackUrl: window.location.pathname });
        throw new Error('Please sign in to continue');
      }

      const response = await fetch(`/api/docs/${selectedFile.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          signIn(undefined, { callbackUrl: window.location.pathname });
          throw new Error('Not authorized - Please sign in');
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      setFiles(files.filter(f => f.id !== selectedFile.id));
      setSelectedFile(null);
      setContent('');
      setTitle('');
      setEditMode(false);
      setError('');
    } catch (err) {
      console.error('Error deleting document:', err);
      if (err instanceof Error && (err.message.includes('401') || err.message.includes('sign in'))) {
        setError(err.message);
      } else {
        setError('Failed to delete document');
      }
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const getCurrentPathFiles = () => {
    return files
      .filter(file => file.path === currentPath)
      .sort((a, b) => a.order - b.order);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = files.findIndex(f => f.id === active.id);
      const newIndex = files.findIndex(f => f.id === over?.id);

      const updatedFiles = arrayMove(files, oldIndex, newIndex);
      // Update order property for all files
      const reorderedFiles = updatedFiles.map((file, index) => ({
        ...file,
        order: index
      }));
      setFiles(reorderedFiles);

      // Save the new order to the backend
      try {
        fetch('/api/docs/reorder', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            files: reorderedFiles.map(f => ({ id: f.id, order: f.order }))
          }),
        });
      } catch (err) {
        console.error('Error saving document order:', err);
      }
    }
  };

  const getSubdirectories = () => {
    const paths = new Set(files.map(file => file.path));
    return Array.from(paths)
      .filter(path => path.startsWith(currentPath) && path !== currentPath)
      .filter(path => {
        const relativePath = path.slice(currentPath.length);
        return !relativePath.includes('/') || relativePath.split('/').length === 1;
      });
  };

  const markdownComponents = {
    code({ className, children, ...props }: any) {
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
              backgroundColor: '#1e293b',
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
    }
  };

  const ErrorMessage = () => error ? (
    <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg dark:bg-red-200 dark:text-red-800" role="alert">
      {error}
    </div>
  ) : null;

  if (!isAdmin) {
    return null; // Don't render anything while redirecting
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <ErrorMessage />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Documentation</h1>
          <div className="mt-2 flex items-center space-x-2 text-sm text-gray-500">
            <span>Current path:</span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => setCurrentPath('/')}
                className="hover:text-gray-700"
              >
                root
              </button>
              {currentPath !== '/' && currentPath.split('/').map((segment, index, array) => (
                <div key={index} className="flex items-center space-x-1">
                  <span>/</span>
                  <button
                    onClick={() => setCurrentPath('/' + array.slice(0, index + 1).join('/'))}
                    className="hover:text-gray-700"
                  >
                    {segment}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex-shrink-0 inline-flex items-center justify-center rounded-md border border-transparent bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 cursor-pointer">
            Upload Markdown
            <input
              type="file"
              accept=".md"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
          <button
            className="flex-shrink-0 inline-flex items-center justify-center rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 shadow-sm hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            onClick={() => {
              const id = `${currentPath === '/' ? '' : currentPath + '/'}new-${Date.now()}`;
              const newDoc = {
                id,
                title: 'New Document',
                content: '# New Document\n\nStart writing here...',
                lastModified: new Date().toISOString(),
                path: currentPath,
                order: files.length
              };
              setFiles([...files, newDoc]);
              setSelectedFile(newDoc);
              setContent(newDoc.content);
              setTitle(newDoc.title);
              setEditMode(true);
            }}
          >
            New Document
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 min-h-[calc(100vh-15rem)]">
        {/* Document List */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="font-medium">Documents</h2>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700 overflow-y-auto max-h-[calc(100vh-20rem)]">
            {/* Documents */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={getCurrentPathFiles().map(file => file.id)}
                strategy={verticalListSortingStrategy}
              >
                {getCurrentPathFiles().map((file) => (
                  <SortableItem
                    key={file.id}
                    id={file.id}
                    file={file}
                    isSelected={selectedFile?.id === file.id}
                    onSelect={(file) => {
                      setSelectedFile(file);
                      setContent(file.content);
                      setTitle(file.title);
                      setEditMode(false);
                    }}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        </div>

        {/* Editor/Preview */}
        <div className="lg:col-span-9 bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden">
          {selectedFile ? (
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex-1 min-w-0">
                  {editMode ? (
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-700"
                    />
                  ) : (
                    <h3 className="text-lg font-medium truncate">{selectedFile.title}</h3>
                  )}
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  {editMode ? (
                    <>
                      <button
                        onClick={handleSave}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditMode(false);
                          setContent(selectedFile.content);
                          setTitle(selectedFile.title);
                        }}
                        className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setEditMode(true)}
                        className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                      >
                        Edit
                      </button>
                      <button
                        onClick={handleDelete}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-hidden">
                {editMode ? (
                  <div className="h-full">
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full h-full p-4 bg-white dark:bg-slate-800 border-0 focus:ring-0 resize-none text-gray-900 dark:text-white"
                    />
                  </div>
                ) : (
                  <div className="h-full overflow-y-auto">
                    <div className="p-4 prose dark:prose-invert max-w-none text-gray-900 dark:text-white">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw, rehypeSanitize]}
                        components={markdownComponents}
                      >
                        {content}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              Select a document to edit
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 