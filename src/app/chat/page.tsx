'use client';

import { useState, useEffect } from 'react';
import { ApiKeyInput } from '@/components/ApiKeyInput';
import { ChatInput } from '@/components/chat/ChatInput';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { useToast } from '@/components/ui/use-toast';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { chatService } from '@/services/chat';
import { useHotkeys } from 'react-hotkeys-hook';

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

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [crustdataApiKey, setCrustdataApiKey] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { toast } = useToast();

  // Add keyboard shortcut for new chat
  useHotkeys('mod+k', (event) => {
    event.preventDefault();
    handleNewChat();
  });

  // Load chats on mount
  useEffect(() => {
    loadChats();
  }, []);

  // Load chat messages when current chat changes
  useEffect(() => {
    if (currentChat) {
      loadChatMessages(currentChat.id);
    }
  }, [currentChat]);

  const loadChats = async () => {
    try {
      setIsLoadingChats(true);
      const response = await chatService.getChats();
      const chats = response.chats || [];
      setChats(chats);
      
      // If no chats exist, create a new one automatically
      if (chats.length === 0) {
        const newChat = await chatService.createChat("New Conversation");
        setChats([newChat]);
        setCurrentChat(newChat);
        setMessages([]);
      } else {
        // Set current chat to the most recent one
        setCurrentChat(chats[0]);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
      // If we fail to load chats, create a new one
      try {
        const newChat = await chatService.createChat("New Conversation");
        setChats([newChat]);
        setCurrentChat(newChat);
        setMessages([]);
      } catch (createError) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load or create chat",
          variant: "destructive"
        });
      }
    } finally {
      setIsLoadingChats(false);
    }
  };

  const loadChatMessages = async (chatId: string) => {
    try {
      setIsLoading(true);
      const { messages } = await chatService.getChat(chatId);
      setMessages(messages || []);
    } catch (error) {
      console.error('Error loading chat messages:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load chat messages",
        variant: "destructive"
      });
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const chat = await chatService.createChat("New Conversation");
      setChats(prev => [chat, ...prev]);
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
  };

  const handleChatSelect = (chat: Chat) => {
    setCurrentChat(chat);
  };

  const handleDeleteChat = async (chatId: string) => {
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
  };

  const handleUpdateChatTitle = async (chatId: string, title: string) => {
    try {
      await chatService.updateChat(chatId, title);
      setChats(prev => prev.map(chat => 
        chat.id === chatId ? { ...chat, title } : chat
      ));
      if (currentChat?.id === chatId) {
        setCurrentChat(prev => prev ? { ...prev, title } : null);
      }
    } catch (error) {
      console.error('Error updating chat:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update chat title",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || !currentChat) return;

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

      // Refresh the chats list to update the preview
      loadChats();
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
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 flex overflow-hidden pt-16">
        {/* Sidebar Toggle for Mobile */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="fixed left-4 top-20 md:hidden z-30 p-2 bg-primary text-primary-foreground rounded-full shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isSidebarOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Sidebar - Made narrower */}
        <div className={`fixed md:static inset-y-0 left-0 z-20 w-64 bg-card/80 backdrop-blur-xl border-r border-border transform transition-transform duration-200 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 mt-16 md:mt-0 overflow-hidden flex flex-col`}>
          <div className="flex-1 flex flex-col h-full">
            <div className="p-4 border-b border-border">
              <Button 
                onClick={handleNewChat}
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                New Chat
                <kbd className="ml-auto text-xs bg-primary-foreground/20 px-1.5 py-0.5 rounded">⌘K</kbd>
              </Button>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto p-2">
              {isLoadingChats ? (
                <div className="flex items-center justify-center h-20">
                  <div className="animate-spin h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full" />
                </div>
              ) : chats.length === 0 ? (
                <div className="text-center text-muted-foreground p-4">
                  No conversations yet
                </div>
              ) : (
                <div className="space-y-2">
                  {chats.map(chat => (
                    <div
                      key={chat.id}
                      onClick={() => handleChatSelect(chat)}
                      className={`group p-3 rounded-lg border hover:border-border cursor-pointer transition-colors ${
                        currentChat?.id === chat.id
                          ? 'bg-primary/10 border-primary/30'
                          : 'bg-primary/5 border-border/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-sm truncate flex-1 mr-2">{chat.title}</div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteChat(chat.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
            <div className="p-4 border-t border-border mt-auto">
              <ApiKeyInput onApiKeyChange={setCrustdataApiKey} />
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] relative">
          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 ring-4 ring-primary/20 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-primary/60">
                    <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 00-1.032-.211 50.89 50.89 0 00-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 002.433 3.984L7.28 21.53A.75.75 0 016 21v-4.03a48.527 48.527 0 01-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979z" />
                    <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 001.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0015.75 7.5z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Start a New Conversation</h2>
                  <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                    Ask anything about Crustdata APIs and get instant, accurate responses.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div key={message.id} className="group relative flex items-start max-w-4xl mx-auto">
                  {/* Avatar */}
                  <div className="flex-shrink-0 mr-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      message.role === 'assistant' 
                        ? 'bg-primary/10 ring-2 ring-primary/20' 
                        : 'bg-indigo-500/10 ring-2 ring-indigo-500/20'
                    }`}>
                      {message.role === 'assistant' ? (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-primary/60">
                          <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 00-1.032-.211 50.89 50.89 0 00-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 002.433 3.984L7.28 21.53A.75.75 0 016 21v-4.03a48.527 48.527 0 01-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979z" />
                          <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 001.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0015.75 7.5z" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-500">
                          <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className={`flex-1 overflow-hidden ${
                    message.role === 'assistant' 
                      ? 'prose prose-slate dark:prose-invert max-w-none leading-relaxed' 
                      : ''
                  }`}>
                    {message.role === 'assistant' ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw]}
                        components={{
                          code({ node, inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            return !inline && match ? (
                              <SyntaxHighlighter
                                style={oneDark as any}
                                language={match[1]}
                                PreTag="div"
                                className="rounded-lg my-3 text-[13px] sm:text-sm shadow-sm"
                                {...props}
                              >
                                {String(children).replace(/\n$/, '')}
                              </SyntaxHighlighter>
                            ) : (
                              <code className={`${className} font-mono text-[13px] sm:text-sm bg-muted px-1.5 py-0.5 rounded`} {...props}>
                                {children}
                              </code>
                            );
                          },
                          p: ({ children }) => (
                            <p className="mb-3 last:mb-0 text-[15px] sm:text-base">
                              {children}
                            </p>
                          ),
                          ul: ({ children }) => (
                            <ul className="list-disc ml-4 mb-3 space-y-1.5 text-[15px] sm:text-base">
                              {children}
                            </ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="list-decimal ml-4 mb-3 space-y-1.5 text-[15px] sm:text-base">
                              {children}
                            </ol>
                          ),
                          li: ({ children }) => (
                            <li className="mb-1 leading-relaxed">
                              {children}
                            </li>
                          ),
                          a: ({ children, href }) => (
                            <a 
                              href={href}
                              className="text-primary-600 dark:text-primary-400 hover:underline"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-[15px] sm:text-base whitespace-pre-wrap">
                        {message.content}
                      </p>
                    )}
                  </div>

                  {/* Copy Button - Only for Assistant Messages */}
                  {message.role === 'assistant' && (
                    <button 
                      onClick={() => navigator.clipboard.writeText(message.content)}
                      className="opacity-0 group-hover:opacity-100 absolute -right-10 top-2 p-2 rounded-lg bg-background/50 hover:bg-background text-muted-foreground hover:text-foreground transition-all"
                      title="Copy message"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                <div className="flex-shrink-0 mr-4">
                  <div className="w-8 h-8 rounded-full bg-primary/10 ring-2 ring-primary/20 flex items-center justify-center">
                    <div className="animate-spin h-4 w-4 border-2 border-primary/30 border-t-primary rounded-full" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="bg-card rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center space-x-3">
                      <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" />
                      <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce [animation-delay:0.2s]" />
                      <div className="h-2 w-2 rounded-full bg-primary/40 animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-border bg-background/80 backdrop-blur-lg sticky bottom-0">
            <div className="max-w-[85ch] mx-auto px-6 py-4">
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