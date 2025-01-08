"use client"

import { UserCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import Image from 'next/image';
import { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { SyntaxHighlighterProps } from 'react-syntax-highlighter';

// Enhanced theme with better visual hierarchy and accessibility
const customTheme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: 'rgb(15, 23, 42)',
    backgroundColor: 'rgb(15, 23, 42)', 
    borderRadius: '1rem',
    margin: '1.5rem 0',
    padding: '1.5rem',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: 'transparent',
    backgroundColor: 'transparent',
    textShadow: 'none',
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontSize: '0.9rem',
    lineHeight: '1.6',
  },
} as const;

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  isLoading?: boolean;
  avatar?: string;
  name?: string;
  timestamp?: string;
}

type CodeProps = {
  inline?: boolean;
  className?: string;
  children?: ReactNode;
} & ComponentPropsWithoutRef<'code'>;

const Code = ({ inline, className, children = '', ...props }: CodeProps) => {
  const match = /language-(\w+)/.exec(className || '');
  const syntaxProps: Partial<SyntaxHighlighterProps> = {
    style: customTheme,
    language: match ? match[1] : undefined,
    PreTag: "div",
    customStyle: {
      margin: 0,
      padding: '1.5rem',
      paddingTop: '2.5rem', // Added extra padding at top to prevent overlap
      background: 'rgb(15, 23, 42)',
      borderRadius: '1rem',
    }
  };

  return !inline && match ? (
    <div className="relative group my-8">
      <div className="absolute -top-4 left-4 px-4 py-1.5 rounded-full bg-slate-800/95 text-xs font-semibold text-slate-300 backdrop-blur-sm border border-slate-700/50 shadow-lg z-10">
        {match[1].toUpperCase()}
      </div>
      <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-1 group-hover:translate-y-0">
        <button
          onClick={() => {
            navigator.clipboard.writeText(String(children));
          }}
          className="p-2.5 rounded-lg bg-slate-700/95 hover:bg-slate-600/95 text-slate-300 hover:text-white transition-all duration-300 backdrop-blur-sm shadow-lg group/button"
          title="Copy code"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform group-hover/button:scale-110 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </button>
      </div>
      <div className="rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl bg-slate-900/70 backdrop-blur-sm transform-gpu transition duration-500 ease-out hover:scale-[1.02] hover:shadow-emerald-500/10">
        <SyntaxHighlighter {...syntaxProps}>
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      </div>
    </div>
  ) : (
    <code className="px-2.5 py-1.5 rounded-md bg-slate-800/90 text-sm font-mono border border-slate-700/40 shadow-sm backdrop-blur-sm text-slate-200" {...props}>
      {children}
    </code>
  );
};

export function ChatMessage({ role, content, isLoading, avatar, name, timestamp }: ChatMessageProps) {
  const displayName = name || (role === 'user' ? 'You' : 'Assistant');
  const messageTime = timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div 
      className={`
        group/message flex gap-6 px-8 py-10 transition-all duration-500
        ${role === 'assistant' 
          ? 'bg-gradient-to-r from-slate-800/50 via-slate-800/30 to-transparent border-y border-slate-700/30' 
          : 'hover:bg-slate-800/20'}
        ${isLoading ? 'animate-pulse' : ''}
      `}
    >
      <div className="flex-shrink-0 transition-transform duration-500 group-hover/message:scale-105">
        {role === 'user' ? (
          avatar ? (
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 opacity-60 blur-md group-hover/message:opacity-100 transition-opacity duration-500"></div>
              <Image 
                src={avatar} 
                alt={displayName}
                width={44}
                height={44}
                className="relative rounded-full object-cover ring-2 ring-slate-700 shadow-lg"
              />
            </div>
          ) : (
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 opacity-60 blur-md group-hover/message:opacity-100 transition-opacity duration-500"></div>
              <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg ring-2 ring-slate-700">
                <UserCircle className="w-7 h-7 text-white/90" />
              </div>
            </div>
          )
        ) : (
          <div className="relative">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 opacity-60 blur-md group-hover/message:opacity-100 transition-opacity duration-500"></div>
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center shadow-lg ring-2 ring-slate-700">
              <svg className="w-7 h-7 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-4 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm text-slate-100">{displayName}</span>
            <span className="h-1 w-1 rounded-full bg-slate-500"></span>
            <span className="text-xs text-slate-400 tabular-nums">{messageTime}</span>
          </div>
          {role === 'assistant' && (
            <button
              onClick={() => navigator.clipboard.writeText(content)}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/60 transition-all duration-300 opacity-0 group-hover/message:opacity-100 focus:opacity-100"
              title="Copy message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          )}
        </div>
        
        {isLoading ? (
          <div className="flex items-center space-x-3 py-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/90 animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/90 animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/90 animate-bounce"></div>
          </div>
        ) : (
          <div className="prose prose-slate dark:prose-invert prose-headings:text-slate-100 prose-p:text-slate-300 prose-strong:text-slate-200 prose-code:text-slate-200 max-w-none">
            <ReactMarkdown
              components={{
                code: (props) => {
                  if (!props.children) return null;
                  return <Code {...props} />;
                },
                p: ({ children }) => (
                  <p className="text-slate-300 leading-relaxed">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside space-y-2 text-slate-300">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside space-y-2 text-slate-300">{children}</ol>
                ),
                li: ({ children }) => (
                  <li className="text-slate-300 leading-relaxed">{children}</li>
                ),
                a: ({ children, href }) => (
                  <a href={href} className="text-blue-400 hover:text-blue-300 underline underline-offset-4 decoration-blue-400/30 hover:decoration-blue-300/50 transition-colors duration-300">{children}</a>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-slate-100">{children}</strong>
                ),
                em: ({ children }) => (
                  <em className="text-slate-300 italic">{children}</em>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-slate-700/70 pl-6 italic text-slate-400">{children}</blockquote>
                ),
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