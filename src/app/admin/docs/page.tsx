'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';

interface DocFile {
  name: string;
  content: string;
}

export default function AdminDocsPage() {
  const [files, setFiles] = useState<DocFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchDocs();
  }, [user, router]);

  const fetchDocs = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/docs/list`);
      if (!response.ok) throw new Error('Failed to fetch docs');
      const data = await response.json();
      setFiles(data.files);
    } catch (error) {
      console.error('Error fetching docs:', error);
      setError('Failed to load documentation files');
    }
  };

  const handleFileSelect = async (fileName: string) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/docs/file/${fileName}`);
      if (!response.ok) throw new Error('Failed to fetch file');
      const data = await response.json();
      setContent(data.content);
      setSelectedFile(fileName);
      setError('');
    } catch (error) {
      console.error('Error fetching file:', error);
      setError('Failed to load file content');
    }
  };

  const handleSave = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/docs/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: selectedFile,
          content,
        }),
      });

      if (!response.ok) throw new Error('Failed to save file');
      setError('');
      fetchDocs(); // Refresh file list
    } catch (error) {
      console.error('Error saving file:', error);
      setError('Failed to save file');
    }
  };

  const handleCreate = async () => {
    if (!newFileName) {
      setError('Please enter a file name');
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/docs/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: newFileName.endsWith('.md') ? newFileName : `${newFileName}.md`,
          content: '# New Documentation\n\nStart writing your documentation here...',
        }),
      });

      if (!response.ok) throw new Error('Failed to create file');
      setError('');
      setNewFileName('');
      fetchDocs(); // Refresh file list
    } catch (error) {
      console.error('Error creating file:', error);
      setError('Failed to create file');
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
            <div className="w-full lg:w-64 space-y-6">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Documentation Files</h2>
                <div className="space-y-2">
                  {files.map((file) => (
                    <button
                      key={file.name}
                      onClick={() => handleFileSelect(file.name)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm ${
                        selectedFile === file.name
                          ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {file.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Create New File</h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="filename.md"
                    className="form-input w-full"
                  />
                  <button
                    onClick={handleCreate}
                    className="w-full btn-primary"
                  >
                    Create File
                  </button>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4">
                {selectedFile ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Editing: {selectedFile}
                      </h2>
                      <button
                        onClick={handleSave}
                        className="btn-primary !w-auto"
                      >
                        Save Changes
                      </button>
                    </div>
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full h-[calc(100vh-300px)] p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-sm"
                    />
                  </>
                ) : (
                  <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                    Select a file to edit or create a new one
                  </div>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg">
              {error}
            </div>
          )}
        </div>
      </div>
    </>
  );
} 