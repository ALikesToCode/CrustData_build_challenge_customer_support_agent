'use client';

import { Message } from '@/types';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ComponentPropsWithoutRef } from 'react';

interface ChatMessagesProps {
  messages: Message[];
}

interface CodeProps extends ComponentPropsWithoutRef<'code'> {
  inline?: boolean;
  className?: string;
  children: React.ReactNode;
}

export default function ChatMessages({ messages }: ChatMessagesProps) {
  return (
    <div className="h-full overflow-y-auto scrollbar-hide">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} group`}
          >
            {message.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white text-sm font-medium mr-3 mt-1 shadow-sm ring-4 ring-white dark:ring-slate-900">
                AI
              </div>
            )}
            <div
              className={`relative max-w-[85%] rounded-2xl px-5 py-3.5 shadow-md transition-all duration-200 group-hover:shadow-lg ${
                message.role === 'user'
                  ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white'
                  : 'bg-white dark:bg-slate-800/95 text-slate-900 dark:text-slate-100 shadow-xl dark:shadow-slate-950/50'
              }`}
            >
              <ReactMarkdown
                components={{
                  code({ inline, className, children, ...props }: CodeProps) {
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
                      <code className={`${className} font-mono text-[13px] sm:text-sm ${
                        message.role === 'user'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      } px-1.5 py-0.5 rounded`} {...props}>
                        {children}
                      </code>
                    );
                  },
                  p: ({ children }) => (
                    <p className="mb-3 last:mb-0 text-[15px] sm:text-base leading-relaxed">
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
                    <li className="mb-1 leading-relaxed">{children}</li>
                  ),
                  a: ({ children, href }) => (
                    <a 
                      href={href} 
                      className={`underline decoration-2 transition-colors duration-200 ${
                        message.role === 'user' 
                          ? 'text-white decoration-white/30 hover:decoration-white/50' 
                          : 'text-primary-500 dark:text-primary-400 decoration-primary-500/30 dark:decoration-primary-400/30 hover:text-primary-600 dark:hover:text-primary-300 hover:decoration-primary-500/50 dark:hover:decoration-primary-400/50'
                      }`}
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  ),
                }}
                className={`prose max-w-none prose-sm sm:prose-base ${
                  message.role === 'user'
                    ? 'prose-invert'
                    : 'prose-slate dark:prose-invert'
                }`}
              >
                {message.content}
              </ReactMarkdown>
            </div>
            {message.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 text-sm font-medium ml-3 mt-1 shadow-sm ring-4 ring-white dark:ring-slate-900">
                You
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
} 