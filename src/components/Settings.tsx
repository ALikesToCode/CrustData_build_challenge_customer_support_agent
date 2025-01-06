'use client';

import { useState } from 'react';

interface SettingsProps {
  crustdataApiKey: string;
  setCrustdataApiKey: (key: string) => void;
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;
}

export default function Settings({
  crustdataApiKey,
  setCrustdataApiKey,
  geminiApiKey,
  setGeminiApiKey,
}: SettingsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-slate-200 dark:border-slate-700">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center space-x-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span className="font-medium">Settings</span>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="p-4 space-y-4 border-t border-slate-200 dark:border-slate-700">
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div className="space-y-2">
              <label htmlFor="geminiApiKey" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Gemini API Key
              </label>
              <input
                type="password"
                id="geminiApiKey"
                name="geminiApiKey"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="Enter your Gemini API key"
                className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                autoComplete="off"
              />
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${geminiApiKey ? 'bg-green-500' : 'bg-yellow-500'}`} />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {geminiApiKey 
                    ? "Using provided API key" 
                    : "Using environment variable (if available)"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="crustdataApiKey" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Crustdata API Key <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="password"
                id="crustdataApiKey"
                name="crustdataApiKey"
                value={crustdataApiKey}
                onChange={(e) => setCrustdataApiKey(e.target.value)}
                placeholder="Enter your Crustdata API key"
                className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                autoComplete="off"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optional. Provides access to additional Crustdata-specific features
              </p>
            </div>
          </form>
        </div>
      )}
    </div>
  );
} 