'use client';

import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import { useAuth } from '@/contexts/AuthContext';
import { Message } from '@/types';

export default function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      const container = messagesEndRef.current.parentElement;
      container?.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    // Check rate limit for non-logged-in users
    if (!user && messageCount >= 25) {
      alert('You have reached the message limit. Please sign in for unlimited access.');
      return;
    }

    setIsLoading(true);
    const newMessage: Message = { role: 'user', content: message };
    setMessages(prev => [...prev, newMessage]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) throw new Error('Failed to send message');
      const data = await response.json();

      setMessages(prev => [...prev, { role: 'assistant' as const, content: data.message }]);
      if (!user) setMessageCount(prev => prev + 1);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, { role: 'assistant' as const, content: 'Sorry, there was an error processing your message.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-slate-50 via-slate-100 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      <Navbar />
      <div className="flex-1 flex flex-col pt-14">
        <header className="py-4 px-4 bg-gradient-to-b from-white/80 to-white/0 dark:from-slate-950/80 dark:to-slate-900/0 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto w-full">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Chat with CrustData AI</h1>
            {!user && (
              <div className="mt-2 flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-300">
                <svg className="h-5 w-5 text-primary-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                <span>
                  {messageCount}/25 messages used. {' '}
                  <a href="/login" className="font-medium text-primary-500 hover:text-primary-400 underline">
                    Sign in
                  </a>
                  {' '}for unlimited access
                </span>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 flex flex-col min-h-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm">
          <div className="flex-1 overflow-hidden">
            <ChatMessages messages={messages} />
            <div ref={messagesEndRef} className="h-0" />
          </div>
          <div className="border-t border-slate-200 dark:border-slate-700/75 px-4 py-4 bg-white dark:bg-slate-900 shadow-lg">
            <div className="max-w-5xl mx-auto w-full">
              <ChatInput onSendMessage={handleSendMessage} disabled={isLoading || (!user && messageCount >= 25)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 