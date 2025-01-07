'use client';

import { Message } from '@/types';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

interface CodeProps {
  inline?: boolean;
  className?: string;
  children: React.ReactNode;
  [key: string]: unknown;
}

export default function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const isDarkTheme = resolvedTheme === 'dark';

  return (
    <div className="h-full overflow-y-auto scrollbar-hide">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} group`}
          >
            {message.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-medium mr-3 mt-1 shadow-sm ring-4 ring-background-primary">
                AI
              </div>
            )}
            <div
              className={`relative max-w-[85%] rounded-2xl px-5 py-3.5 shadow-md transition-all duration-200 group-hover:shadow-lg ${
                message.role === 'user'
                  ? 'bg-primary-600 text-white'
                  : 'bg-background-primary text-text-primary border border-border'
              }`}
            >
              <ReactMarkdown
                components={{
                  code({ inline, className, children, ...props }: CodeProps) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <SyntaxHighlighter
                        style={oneDark}
                        language={match[1]}
                        PreTag="div"
                        className="rounded-lg my-3 text-[13px] sm:text-sm shadow-sm"
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={`${className} font-mono text-[13px] sm:text-sm ${
                        message.role === 'user'
                          ? 'bg-primary-500/20 text-white'
                          : isDarkTheme
                            ? 'bg-background-secondary text-text-primary'
                            : 'bg-background-secondary text-text-primary'
                      } px-1.5 py-0.5 rounded`} {...props}>
                        {children}
                      </code>
                    );
                  },
                  p: ({ children }) => (
                    <p className={`mb-3 last:mb-0 text-[15px] sm:text-base leading-relaxed ${
                      message.role === 'user' ? 'text-white' : ''
                    }`}>
                      {children}
                    </p>
                  ),
                  ul: ({ children }) => (
                    <ul className={`list-disc ml-4 mb-3 space-y-1.5 text-[15px] sm:text-base ${
                      message.role === 'user' ? 'text-white' : ''
                    }`}>
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className={`list-decimal ml-4 mb-3 space-y-1.5 text-[15px] sm:text-base ${
                      message.role === 'user' ? 'text-white' : ''
                    }`}>
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => (
                    <li className={`mb-1 leading-relaxed ${
                      message.role === 'user' ? 'text-white' : ''
                    }`}>
                      {children}
                    </li>
                  ),
                  a: ({ children, href }) => (
                    <a 
                      href={href} 
                      className={`underline decoration-2 ${
                        message.role === 'user'
                          ? 'text-white decoration-white/30 hover:decoration-white/50'
                          : isDarkTheme
                            ? 'text-primary-400 decoration-primary-400/30 hover:decoration-primary-400/50'
                            : 'text-primary-600 decoration-primary-600/30 hover:decoration-primary-600/50'
                      } transition-colors duration-200`}
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  ),
                }}
                className="prose max-w-none prose-sm sm:prose-base prose-p:text-current prose-headings:text-current prose-strong:text-current prose-em:text-current"
              >
                {message.content}
              </ReactMarkdown>
            </div>
            {message.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-background-secondary flex items-center justify-center text-text-primary text-sm font-medium ml-3 mt-1 shadow-sm ring-4 ring-background-primary">
                You
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start group">
            <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-medium mr-3 mt-1 shadow-sm ring-4 ring-background-primary">
              AI
            </div>
            <div className={`relative max-w-[85%] rounded-2xl px-5 py-3.5 shadow-md bg-background-primary border border-border`}>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce"></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 