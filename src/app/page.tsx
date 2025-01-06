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
import Sidebar from '@/components/Sidebar';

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

    // Add user message
    const sessionWithUserMessage = {
      ...currentSession,
      messages: [...currentSession.messages, { role: 'user', content: message }],
    };
    updateSession(sessionWithUserMessage);
    setIsLoading(true);

    try {
      // Prepare request payload
      const payload = {
        message: message,
        api_key: geminiApiKey || "use_env", // Send "use_env" to tell backend to use its environment variable
      };

      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        if (errorData) {
          throw new Error(errorData.detail?.[0]?.msg || errorData.detail?.message || errorData.detail || 'An error occurred');
        } else if (response.status === 422) {
          throw new Error('Invalid request format. Please check your API keys and try again.');
        } else {
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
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
      let errorMessage = 'An error occurred';
      
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch')) {
          errorMessage = 'Could not connect to the server. Please ensure the backend server is running at http://localhost:8000';
        } else {
          errorMessage = error.message;
        }
      }
      
      const updatedSession = {
        ...currentSession,
        messages: [
          ...sessionWithUserMessage.messages,
          {
            role: 'assistant',
            content: `Error: ${errorMessage}`,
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
      <Sidebar apiKey={crustdataApiKey} setApiKey={setCrustdataApiKey} />
      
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