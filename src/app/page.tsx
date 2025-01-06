'use client';

import { useState, useRef, useEffect } from 'react';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import Settings from '@/components/Settings';
import ChatHistory from '@/components/ChatHistory';
import { Message } from '@/types';
import {
  ChatSession,
  createNewSession,
  getAllSessions,
  saveSession,
  deleteSession,
  updateSessionName,
} from '@/utils/storage';

export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [crustdataApiKey, setCrustdataApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load sessions on mount
  useEffect(() => {
    const savedSessions = getAllSessions();
    setSessions(savedSessions);
    
    // Create a new session if none exist
    if (savedSessions.length === 0) {
      const newSession = createNewSession();
      setSessions([newSession]);
      setCurrentSession(newSession);
      saveSession(newSession);
    } else {
      setCurrentSession(savedSessions[0]);
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !currentSession) return;

    // Check for Gemini API key (either from UI or environment)
    const effectiveGeminiKey = geminiApiKey || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!effectiveGeminiKey) {
      const updatedSession = {
        ...currentSession,
        messages: [
          ...currentSession.messages,
          { role: 'user', content: message },
          {
            role: 'assistant',
            content: 'Please provide a Gemini API key in the settings panel or set it in the NEXT_PUBLIC_GEMINI_API_KEY environment variable.',
          },
        ],
      };
      updateSession(updatedSession);
      return;
    }

    // Add user message
    const sessionWithUserMessage = {
      ...currentSession,
      messages: [...currentSession.messages, { role: 'user', content: message }],
    };
    updateSession(sessionWithUserMessage);
    setIsLoading(true);

    try {
      // Prepare request payload
      const payload: any = {
        message: message,
        gemini_api_key: effectiveGeminiKey,
      };

      // Only include crustdata_api_key if it's provided
      if (crustdataApiKey) {
        payload.crustdata_api_key = crustdataApiKey;
      }

      const response = await fetch('http://localhost:8001/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail?.message || errorData.detail || 'An error occurred');
      }

      const data = await response.json();
      if (!data || !data.response) {
        throw new Error('Invalid response format');
      }

      const updatedSession = {
        ...currentSession,
        messages: [...sessionWithUserMessage.messages, { role: 'assistant', content: data.response }],
      };
      updateSession(updatedSession);
    } catch (error) {
      console.error('Chat error:', error);
      const updatedSession = {
        ...currentSession,
        messages: [
          ...sessionWithUserMessage.messages,
          {
            role: 'assistant',
            content: `Error: ${error instanceof Error ? error.message : 'An error occurred'}`,
          },
        ],
      };
      updateSession(updatedSession);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSession = (session: ChatSession) => {
    setCurrentSession(session);
    setSessions(prev =>
      prev.map(s => (s.id === session.id ? session : s))
    );
    saveSession(session);
  };

  const handleNewSession = () => {
    const newSession = createNewSession();
    setSessions(prev => [...prev, newSession]);
    setCurrentSession(newSession);
    saveSession(newSession);
  };

  const handleSessionSelect = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSession(session);
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    if (sessions.length === 1) {
      // Don't delete the last session
      return;
    }

    setSessions(prev => prev.filter(s => s.id !== sessionId));
    deleteSession(sessionId);

    if (currentSession?.id === sessionId) {
      // If we're deleting the current session, switch to another one
      const remainingSessions = sessions.filter(s => s.id !== sessionId);
      setCurrentSession(remainingSessions[0]);
    }
  };

  const handleRenameSession = (sessionId: string, newName: string) => {
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? { ...s, name: newName }
          : s
      )
    );
    updateSessionName(sessionId, newName);
    
    if (currentSession?.id === sessionId) {
      setCurrentSession(prev => prev ? { ...prev, name: newName } : null);
    }
  };

  if (!currentSession) return null;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="white"
                className="w-6 h-6"
              >
                <path
                  fillRule="evenodd"
                  d="M12 2.25c-2.429 0-4.817.178-7.152.521C2.87 3.061 1.5 4.795 1.5 6.741v6.018c0 1.946 1.37 3.68 3.348 3.97 2.335.343 4.723.521 7.152.521 2.429 0 4.817-.178 7.152-.521 1.978-.29 3.348-2.024 3.348-3.97V6.741c0-1.946-1.37-3.68-3.348-3.97A47.194 47.194 0 0 0 12 2.25ZM8.25 8.625a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25Zm2.625 1.125a1.125 1.125 0 1 1 2.25 0 1.125 1.125 0 0 1-2.25 0Zm4.875-1.125a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25Z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-800 dark:text-white">
                API Assistant
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Powered by Crustdata
              </p>
            </div>
          </div>
        </div>

        <Settings
          crustdataApiKey={crustdataApiKey}
          setCrustdataApiKey={setCrustdataApiKey}
          geminiApiKey={geminiApiKey}
          setGeminiApiKey={setGeminiApiKey}
        />

        <ChatHistory
          sessions={sessions}
          currentSession={currentSession}
          onSessionSelect={handleSessionSelect}
          onNewSession={handleNewSession}
          onDeleteSession={handleDeleteSession}
          onRenameSession={handleRenameSession}
        />
      </div>
      
      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative">
        <div className="flex-1 overflow-hidden flex flex-col">
          <ChatMessages 
            messages={currentSession.messages} 
            isLoading={isLoading} 
            messagesEndRef={messagesEndRef}
          />
          <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
        </div>
      </main>
    </div>
  );
} 