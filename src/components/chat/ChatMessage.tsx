"use client"

import { UserCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import Image from 'next/image';

// Create a custom theme based on oneDark with modified background
const customTheme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: 'rgb(51, 65, 85)', // slate-700 color
    backgroundColor: 'rgb(51, 65, 85)', // slate-700 color
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: 'rgb(51, 65, 85)', // slate-700 color
    backgroundColor: 'rgb(51, 65, 85)', // slate-700 color
  },
  'pre > code[class*="language-"]': {
    ...oneDark['pre > code[class*="language-"]'],
    background: 'rgb(51, 65, 85)', // slate-700 color
    backgroundColor: 'rgb(51, 65, 85)', // slate-700 color
  },
};

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  isLoading?: boolean;
  avatar?: string;
  name?: string;
}

interface CodeProps {
  inline?: boolean;
  className?: string;
  children: React.ReactNode;
  [key: string]: boolean | string | React.ReactNode | undefined;
}

export function ChatMessage({ role, content, isLoading, avatar, name }: ChatMessageProps) {
  const displayName = name || (role === 'user' ? 'You' : 'Assistant');

  return (
    <div 
      className={`
        flex gap-4 p-6 transition-all duration-200 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 group
        ${role === 'assistant' ? 'bg-slate-50/80 dark:bg-slate-800/30' : ''}
      `}
    >
      <div className="flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
        {role === 'user' ? (
          avatar ? (
            <Image 
              src={avatar} 
              alt={displayName}
              width={40}
              height={40}
              className="rounded-full object-cover border-2 border-primary-100 dark:border-primary-900 ring-4 ring-primary-50 dark:ring-primary-900/20"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900 dark:to-primary-800 flex items-center justify-center shadow-md ring-4 ring-primary-50 dark:ring-primary-900/20">
              <UserCircle className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            </div>
          )
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-primary-500 dark:from-primary-500 dark:to-primary-400 flex items-center justify-center shadow-md ring-4 ring-primary-100 dark:ring-primary-900/20">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-2.5 min-w-0">
        <div className="font-medium text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <span>{displayName}</span>
          <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        
        {isLoading ? (
          <div className="flex items-center space-x-2 py-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary-600/80 animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-primary-600/80 animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-primary-600/80 animate-bounce"></div>
          </div>
        ) : (
          <div className="prose prose-slate dark:prose-invert max-w-none break-words">
            <ReactMarkdown
              components={{
                code({ inline, className, children, ...props }: CodeProps) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <div className="relative group">
                      <div className="absolute -right-10 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => navigator.clipboard.writeText(String(children))}
                          className="p-2 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-slate-300 transition-colors"
                          title="Copy code"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                      </div>
                      <div className="rounded-lg border border-slate-700/30 overflow-hidden">
                        <SyntaxHighlighter
                          style={customTheme}
                          language={match[1]}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            padding: '1rem',
                            background: 'rgb(51, 65, 85)', // slate-700 color
                          }}
                          {...props}
                        >
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      </div>
                    </div>
                  ) : (
                    <code className={`${className} px-1.5 py-0.5 rounded bg-slate-700/30 text-sm font-mono`} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}