'use client';

import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import { useAuth } from '@/contexts/AuthContext';
import { Message } from '@/types';
import { chatService } from '@/services/chat';
import { rateLimitService } from '@/services/rateLimit';

const WELCOME_MESSAGE = "Hello! I'm here to help you with your questions about the Crustdata API. Please let me know what you would like to know or what you are trying to accomplish and I will do my best to assist you.";

export default function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [remainingMessages, setRemainingMessages] = useState(25);
  const [apiKey, setApiKey] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Add initial welcome message
    setMessages([{ role: 'assistant', content: WELCOME_MESSAGE }]);
    
    // Check initial rate limit
    if (!user) {
      const checkLimit = async () => {
        try {
          const { remaining, total } = await rateLimitService.checkRateLimit();
          setRemainingMessages(remaining);
          setMessageCount(total - remaining);
        } catch (error) {
          console.warn('Initial rate limit check failed:', error);
          // Use default values
          setRemainingMessages(25);
          setMessageCount(0);
        }
      };
      checkLimit();
    }
  }, []); // Only run once on mount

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
    if (!user) {
      try {
        const { isLimited, remaining } = await rateLimitService.checkRateLimit();
        if (isLimited) {
          setMessages(prev => [...prev, { 
            role: 'assistant', 
            content: 'You have reached the message limit. Please sign in for unlimited access.' 
          }]);
          return;
        }
        setRemainingMessages(remaining);
      } catch (error) {
        console.warn('Rate limit check failed:', error);
        // Continue with the message if rate limit check fails
      }
    }

    setIsLoading(true);
    const newMessage: Message = { role: 'user', content: message };
    setMessages(prev => [...prev, newMessage]);

    try {
      const response = await chatService.sendMessage(message, !!user, apiKey);
      setMessages(prev => [...prev, { role: 'assistant', content: response.response }]);
      
      // Increment usage for non-logged-in users
      if (!user) {
        try {
          const { remaining } = await rateLimitService.incrementUsage();
          setRemainingMessages(remaining);
          setMessageCount(25 - remaining);
        } catch (error) {
          console.warn('Rate limit increment failed:', error);
          // Use approximate values if increment fails
          setRemainingMessages(prev => Math.max(0, prev - 1));
          setMessageCount(prev => prev + 1);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      let errorMessage = 'Sorry, there was an error processing your message.';
      
      if (error instanceof Error) {
        if (error.message.includes('Invalid API key')) {
          errorMessage = user 
            ? 'The provided API key is invalid. Please check your API key and try again.'
            : 'There seems to be an issue with our service. Please try again later.';
        } else if (error.message.includes('API key is required')) {
          errorMessage = user
            ? 'Please provide a valid API key to continue.'
            : 'There seems to be an issue with our service. Please try again later.';
        }
      }
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: errorMessage
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background-primary">
      <Navbar />
      <div className="flex-1 flex flex-col pt-14">
        <header className="py-4 px-4 bg-background-primary">
          <div className="max-w-5xl mx-auto w-full">
            <h1 className="text-2xl font-bold text-text-primary">Chat with CrustData AI</h1>
            {user && (
              <div className="mt-4">
                <input
                  type="text"
                  placeholder="Enter your API key (optional)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background-primary border-border text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            )}
            {!user && remainingMessages < 25 && (
              <div className="mt-2 flex items-center space-x-2 text-sm text-text-secondary">
                <svg className="h-5 w-5 text-primary-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                <span>
                  {remainingMessages} messages remaining. {' '}
                  <a href="/login" className="font-medium text-primary-500 hover:text-primary-600 underline">
                    Sign in
                  </a>
                  {' '}for unlimited access
                </span>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 flex flex-col min-h-0 bg-background-primary">
          <div className="flex-1 overflow-y-auto pb-24">
            <ChatMessages messages={messages} isLoading={isLoading} />
            <div ref={messagesEndRef} className="h-0" />
          </div>
          <div className="fixed bottom-0 left-0 right-0 border-t border-border px-4 py-4 bg-background-primary shadow-lg">
            <div className="max-w-5xl mx-auto w-full">
              <ChatInput onSendMessage={handleSendMessage} disabled={isLoading || (!user && remainingMessages <= 0)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 