'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChatInput } from '@/components/chat';
import { ApiKeyInput } from '@/components/ApiKeyInput';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { chatService } from '@/services/chat';
import { useHotkeys } from 'react-hotkeys-hook';
import { useToast } from '@/components/ui/use-toast';
import Navbar from '@/components/Navbar';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import type { Components } from 'react-markdown';

interface Message {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Chat {
  id: string;
  title: string;
}

interface CodeProps {
  className?: string;
  children: React.ReactNode;
}

export default function ChatPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  
  // State hooks
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [crustdataApiKey, setCrustdataApiKey] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);

  // Event handlers with useCallback
  const handleNewChat = useCallback(async () => {
    try {
      const now = new Date();
      const formattedDate = now.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      const title = `Chat - ${formattedDate}`; // e.g., "Chat - Aug 15, 3:45 PM"
      
      const chat = await chatService.createChat(title);
      setChats(prev => [...prev, chat]);
      setCurrentChat(chat);
      setMessages([]);
    } catch (error) {
      console.error('Error creating chat:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create new chat",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleUpdateChatTitle = useCallback(async (chatId: string, newTitle: string) => {
    try {
      await chatService.updateChat(chatId, newTitle);
      setChats(prev => prev.map(chat => 
        chat.id === chatId ? { ...chat, title: newTitle } : chat
      ));
    } catch (error) {
      console.error('Error updating chat title:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update chat title",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleChatSelect = useCallback((chat: Chat) => {
    setCurrentChat(chat);
  }, []);

  const handleDeleteChat = useCallback(async (chatId: string) => {
    try {
      await chatService.deleteChat(chatId);
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      if (currentChat?.id === chatId) {
        const remainingChats = chats.filter(chat => chat.id !== chatId);
        setCurrentChat(remainingChats[0] || null);
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete chat",
        variant: "destructive"
      });
    }
  }, [chats, currentChat, toast]);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!currentChat) return;

    // Add user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      chat_id: currentChat.id,
      role: 'user',
      content: content.trim(),
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await chatService.sendMessage(
        content,
        currentChat.id,
        false,
        crustdataApiKey
      );

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      // Create a new assistant message
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        chat_id: currentChat.id,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMessage]);

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No reader available');
      }

      let fullContent = '';
      // Read the stream
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Convert the chunk to text
        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n');

        // Process each line
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              fullContent += data.text;
              // Update the last message (assistant's message)
              setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.role === 'assistant') {
                  lastMessage.content = fullContent;
                }
                return newMessages;
              });
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }

      // Update chat title after completion
      const updatedChats = await chatService.getChats();
      setChats(updatedChats.chats || []);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentChat, crustdataApiKey, toast]);

  // Keyboard shortcuts
  useHotkeys('mod+k', (event) => {
    event.preventDefault();
    handleNewChat();
  });

  // Effects
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  // Initial load of chats
  useEffect(() => {
    if (!session?.user || status !== 'authenticated' || hasInitialized) return;
    
    const initializeChats = async () => {
      try {
        setIsLoadingChats(true);
        const response = await chatService.getChats();
        const chats = response.chats || [];
        setChats(chats);
        
        if (chats.length > 0) {
          setCurrentChat(chats[0]);
        } else {
          const newChat = await chatService.createChat("New Conversation");
          setChats([newChat]);
          setCurrentChat(newChat);
        }
        setHasInitialized(true);
      } catch (error) {
        console.error('Error initializing chats:', error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load chats",
          variant: "destructive"
        });
      } finally {
        setIsLoadingChats(false);
      }
    };

    initializeChats();
  }, [session?.user, status, hasInitialized, toast]);

  // Load messages only when chat changes
  useEffect(() => {
    if (!currentChat?.id || !session?.user) return;
    
    let isSubscribed = true;
    const chatId = currentChat.id;
    
    const loadMessages = async () => {
      // Don't reload if we already have messages for this chat
      if (messages.some(m => m.chat_id === chatId)) return;
      
      try {
        const { messages: chatMessages } = await chatService.getChat(chatId);
        if (!isSubscribed || currentChat.id !== chatId) return;
        setMessages(chatMessages || []);
      } catch (err) {
        console.error('Error loading chat messages:', err);
        if (!isSubscribed) return;
        toast({
          title: "Error",
          description: err instanceof Error ? err.message : 'Failed to load chat messages',
          variant: "destructive"
        });
        setMessages([]);
      }
    };

    loadMessages();
    
    return () => {
      isSubscribed = false;
    };
  }, [currentChat?.id, session?.user, toast, messages]);

  // Loading state
  if (status === 'loading') {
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

  // Unauthenticated state
  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 bg-background-primary pt-24 pb-12 px-4 sm:px-6 lg:px-8">
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-text-primary mb-4">Please Sign In</h2>
              <p className="text-text-secondary mb-8">You need to be signed in to use the chat feature.</p>
              <button
                onClick={() => router.push('/')}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Go to Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const components: Components = {
    code({ className, children }: CodeProps) {
      const match = /language-(\w+)/.exec(className || '');
      if (!match) {
        return (
          <code className={`${className} bg-muted px-1.5 py-0.5 rounded`}>
            {children}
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
            {String(children).replace(/\n$/, '')}
          </SyntaxHighlighter>
        </div>
      );
    },
    h1: ({ children }) => (
      <h1 className="text-2xl font-bold tracking-tight mt-6 mb-4 first:mt-0">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="text-xl font-semibold tracking-tight mt-6 mb-3">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-lg font-semibold tracking-tight mt-6 mb-3">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="text-base font-semibold tracking-tight mt-4 mb-2">
        {children}
      </h4>
    ),
    p: ({ children }) => (
      <p className="leading-7 [&:not(:first-child)]:mt-4">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="my-4 ml-6 list-disc [&>li]:mt-2">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-4 ml-6 list-decimal [&>li]:mt-2">
        {children}
      </ol>
    ),
    li: ({ children }) => (
      <li className="leading-7">
        {children}
      </li>
    ),
    blockquote: ({ children }) => (
      <blockquote className="mt-4 border-l-2 border-primary pl-4 italic">
        {children}
      </blockquote>
    ),
    a: ({ href, children }) => (
      <a 
        href={href}
        className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    ),
    hr: () => <hr className="my-6 border-border" />,
    table: ({ children }) => (
      <div className="my-4 w-full overflow-y-auto">
        <table className="w-full border-collapse border border-border">
          {children}
        </table>
      </div>
    ),
    th: ({ children }) => (
      <th className="border border-border bg-muted px-4 py-2 text-left font-semibold">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border border-border px-4 py-2">
        {children}
      </td>
    ),
  };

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
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-border">
              <Button 
                onClick={() => {
                  handleNewChat();
                  if (window.innerWidth < 1024) {
                    setIsSidebarOpen(false);
                  }
                }}
                className="w-full flex items-center justify-center gap-2.5 bg-primary hover:bg-primary/90 text-base font-medium transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                New Chat
                <kbd className="hidden sm:block ml-auto text-xs bg-primary-foreground/20 px-2 py-0.5 rounded font-mono">⌘K</kbd>
              </Button>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent hover:scrollbar-thumb-border/80">
              {isLoadingChats ? (
                <div className="flex items-center justify-center h-20">
                  <div className="animate-spin h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full" />
                </div>
              ) : chats.length === 0 ? (
                <div className="text-center text-muted-foreground p-4">
                  No conversations yet
                </div>
              ) : (
                <div className="space-y-2.5">
                  {chats.map(chat => (
                    <div
                      key={chat.id}
                      onClick={() => {
                        handleChatSelect(chat);
                        if (window.innerWidth < 1024) {
                          setIsSidebarOpen(false);
                        }
                      }}
                      className={`group p-3.5 rounded-lg border hover:border-border cursor-pointer transition-all ${
                        currentChat?.id === chat.id
                          ? 'bg-primary/10 border-primary/30 shadow-sm'
                          : 'bg-primary/5 border-border/50 hover:bg-primary/7'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-sm truncate flex-1 mr-3">
                          <div className="flex items-center gap-2 w-full">
                            {editingChatId === chat.id ? (
                              <input
                                type="text"
                                defaultValue={chat.title}
                                className="w-full bg-background px-2 py-1 rounded border border-primary/30 focus:outline-none focus:ring-1 focus:ring-primary"
                                onBlur={(e) => {
                                  const newTitle = e.target.value.trim();
                                  setEditingChatId(null);
                                  if (newTitle && newTitle !== chat.title) {
                                    handleUpdateChatTitle(chat.id, newTitle);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.currentTarget.blur();
                                  } else if (e.key === 'Escape') {
                                    setEditingChatId(null);
                                  }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                              />
                            ) : (
                              <>
                                <span className="truncate">{chat.title}</span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingChatId(chat.id);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-primary/10 rounded-md transition-all"
                                  aria-label="Edit chat title"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                                    <path d="m15 5 4 4"/>
                                  </svg>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteChat(chat.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-destructive/10 rounded-md transition-all"
                          aria-label="Delete chat"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* API Key Section */}
            <div className="p-4 border-t border-border mt-auto bg-card/50">
              <ApiKeyInput apiKey={crustdataApiKey} onApiKeyChange={setCrustdataApiKey} />
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] relative">
          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-6 sm:space-y-8">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 sm:space-y-6 p-4">
                <div className="w-16 sm:w-20 h-16 sm:h-20 rounded-full bg-primary/10 ring-8 ring-primary/20 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 sm:w-10 h-8 sm:h-10 text-primary/60">
                    <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 00-1.032-.211 50.89 50.89 0 00-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 002.433 3.984L7.28 21.53A.75.75 0 016 21v-4.03a48.527 48.527 0 01-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979z" />
                    <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 001.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0015.75 7.5z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-2 sm:mb-3">Start a New Conversation</h2>
                  <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
                    Ask anything about Crustdata APIs and get instant, accurate responses tailored to your needs.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className="group relative flex items-start max-w-4xl mx-auto">
                  {/* Avatar */}
                  <div className="flex-shrink-0 mr-3 sm:mr-5">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${
                      message.role === 'assistant' 
                        ? 'bg-primary/10 ring-3 ring-primary/20' 
                        : 'bg-indigo-500/10 ring-3 ring-indigo-500/20'
                    }`}>
                      {message.role === 'assistant' ? (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6 text-primary/60">
                          <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 00-1.032-.211 50.89 50.89 0 00-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 002.433 3.984L7.28 21.53A.75.75 0 016 21v-4.03a48.527 48.527 0 01-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979z" />
                          <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 001.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0015.75 7.5z" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500">
                          <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="flex-1 overflow-hidden">
                    {message.role === 'assistant' ? (
                      <div className="prose prose-slate dark:prose-invert max-w-none">
                        <div className="rounded-xl bg-card/50 p-4 sm:p-6">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeRaw]}
                            components={{
                              ...components,
                              p: ({ children }) => (
                                <p className="mb-4 last:mb-0 leading-7">
                                  {children}
                                </p>
                              ),
                              ul: ({ children }) => (
                                <ul className="mb-4 ml-6 list-disc space-y-2">
                                  {children}
                                </ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="mb-4 ml-6 list-decimal space-y-2">
                                  {children}
                                </ol>
                              ),
                              li: ({ children }) => (
                                <li className="leading-7">
                                  {children}
                                </li>
                              ),
                              code({ className, children }: CodeProps) {
                                const match = /language-(\w+)/.exec(className || '');
                                if (!match) {
                                  return (
                                    <code className="px-1.5 py-0.5 rounded-md bg-primary/10 text-sm">
                                      {children}
                                    </code>
                                  );
                                }
                                return (
                                  <div className="relative rounded-lg my-4 overflow-hidden bg-muted/50">
                                    <div className="absolute top-0 right-0 px-4 py-1 text-xs font-medium text-muted-foreground bg-muted/50 rounded-bl-lg border-l border-b border-border">
                                      {match[1]}
                                    </div>
                                    <SyntaxHighlighter
                                      style={oneDark}
                                      language={match[1]}
                                      PreTag="div"
                                      customStyle={{
                                        margin: 0,
                                        borderRadius: '0.5rem',
                                        padding: '2rem 1rem 1rem',
                                        fontSize: '0.875rem',
                                        lineHeight: 1.5,
                                        background: 'transparent'
                                      }}
                                    >
                                      {String(children).replace(/\n$/, '')}
                                    </SyntaxHighlighter>
                                  </div>
                                );
                              }
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-primary/5 p-4 sm:p-6">
                        <p className="text-sm sm:text-base leading-7">
                          {message.content}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Copy Button */}
                  {message.role === 'assistant' && (
                    <button 
                      onClick={() => navigator.clipboard.writeText(message.content)}
                      className="opacity-0 group-hover:opacity-100 absolute -right-12 top-0 p-2.5 rounded-lg bg-background/80 hover:bg-background text-muted-foreground hover:text-foreground transition-all hidden sm:block"
                      title="Copy message"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                    </button>
                  )}
                </div>
              ))
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-start max-w-4xl mx-auto">
                <div className="flex-shrink-0 mr-3 sm:mr-5">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary/10 ring-3 ring-primary/20 flex items-center justify-center">
                    <div className="animate-spin h-4 w-4 sm:h-5 sm:w-5 border-2 border-primary/30 border-t-primary rounded-full" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="bg-card rounded-2xl p-4 sm:p-5 shadow-sm">
                    <div className="flex items-center space-x-4">
                      <div className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-primary/40 animate-bounce" />
                      <div className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-primary/40 animate-bounce [animation-delay:0.2s]" />
                      <div className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-primary/40 animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-border bg-background/95 backdrop-blur-xl sticky bottom-0">
            <div className="max-w-[85ch] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
              <ChatInput 
                onSendMessage={handleSendMessage} 
                disabled={isLoading}
                placeholder={
                  crustdataApiKey
                    ? "Ask anything about Crustdata APIs..."
                    : "Ask anything about Crustdata APIs... (API key optional)"
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 