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

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentMessage, setCurrentMessage] = useState("");
  const [crustdataApiKey, setCrustdataApiKey] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { toast } = useToast();

  // Initialize conversation ID
  useEffect(() => {
    if (!conversationId) {
      setConversationId(crypto.randomUUID());
    }
  }, []);

  const handleSendMessage = async (content: string) => {
    if (!content.trim()) return;

    // Add user message
    const userMessage: Message = {
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content,
          api_key: crustdataApiKey || 'use_env'
        }),
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      // Create a new assistant message
      const assistantMessage: Message = {
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString(),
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
      <div className="flex-1 flex overflow-hidden">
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
        } md:translate-x-0`}>
          <div className="h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Conversations</h2>
              <Button variant="outline" size="sm" className="px-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span className="ml-2">New Chat</span>
              </Button>
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto space-y-2">
              <div className="p-3 rounded-lg bg-primary/5 border border-border/50 hover:border-border cursor-pointer transition-colors">
                <div className="font-medium text-sm">Previous Chat</div>
                <div className="text-xs text-muted-foreground mt-1 truncate">Last message preview...</div>
              </div>
            </div>

            {/* API Key Section */}
            <div className="mt-4">
              <ApiKeyInput onApiKeyChange={setCrustdataApiKey} />
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] relative pt-16">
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
                  <h2 className="text-xl font-semibold text-foreground">Welcome to Crustdata Chat</h2>
                  <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                    Ask anything about Crustdata APIs and get instant, accurate responses.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const isConsecutiveMessage = index > 0 && messages[index - 1].role === message.role;
                return (
                  <div key={index} className="group relative flex items-start max-w-4xl mx-auto">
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
                            code({ node, inline, className, children, ...props }: {
                              node?: any;
                              inline?: boolean;
                              className?: string;
                              children: React.ReactNode;
                            }) {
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
                );
              })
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
                placeholder={crustdataApiKey ? "Ask anything about Crustdata APIs..." : "Ask anything about Crustdata APIs... (API key optional)"}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 