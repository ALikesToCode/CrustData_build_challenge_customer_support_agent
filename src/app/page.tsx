'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import LoginModal from '@/components/LoginModal';
import { useState } from 'react';
import { ChatBubbleLeftIcon, ChartBarIcon, UsersIcon } from '@heroicons/react/24/outline';

// Move to environment variables
const ALLOW_SIGNUP = process.env.NEXT_PUBLIC_ALLOW_SIGNUP === 'true';

export default function HomePage() {
  const { user } = useAuth();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 via-slate-100 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      <Navbar />
      <main className="relative isolate">
        {/* Background gradient */}
        <div 
          aria-hidden="true" 
          className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
        >
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary-400 to-primary-600 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" />
        </div>

        {/* Hero section */}
        <section className="px-6 pt-24 sm:pt-32 lg:pt-40">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl text-slate-900 dark:text-white">
              CrustData AI Assistant
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300">
              Your intelligent companion for data analysis and insights. Powered by advanced AI to help you understand and work with your data more effectively.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                href="/chat"
                className="rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-primary-700 hover:to-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5"
              >
                Start Chatting
              </Link>
              <Link
                href="/docs"
                className="group text-sm font-semibold leading-6 text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 flex items-center gap-1 transition-colors"
              >
                Read Documentation <span className="inline-block transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Features section */}
        <section className="mx-auto mt-32 max-w-7xl px-6 sm:mt-40">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-base font-semibold leading-7 text-primary-600 dark:text-primary-400">Powerful Features</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Everything you need for data analysis
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
              {features.map((feature) => (
                <div 
                  key={feature.name} 
                  className="flex flex-col bg-white dark:bg-slate-800 rounded-2xl p-6 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-xl transition-all duration-200 hover:scale-105 hover:shadow-2xl hover:border-primary-500/20 dark:hover:border-primary-400/20"
                >
                  <dt className="flex items-center gap-x-3 text-lg font-semibold leading-7 text-slate-900 dark:text-white">
                    <feature.Icon className="h-6 w-6 flex-none text-primary-600 dark:text-primary-400" aria-hidden="true" />
                    {feature.name}
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-slate-600 dark:text-slate-300">
                    <p className="flex-auto">{feature.description}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* CTA section */}
        <section className="mx-auto mt-32 max-w-7xl px-6 sm:mt-40 mb-24">
          <div className="relative isolate overflow-hidden">
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-primary-700 rounded-3xl" />
            <div className="absolute inset-0 bg-grid-white/10 mask-gradient" />
            
            {/* Content */}
            <div className="relative px-6 py-24 sm:px-24 sm:py-32">
              <div className="mx-auto max-w-2xl text-center">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Ready to transform your data experience?
                </h2>
                <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-100">
                  Join us today and experience the power of AI-driven data analysis. Get started in minutes with our intuitive platform.
                </p>
                <div className="mt-10 flex items-center justify-center gap-x-6">
                  {user ? (
                    <Link
                      href="/chat"
                      className="rounded-xl bg-white px-8 py-4 text-base font-semibold text-primary-700 shadow-lg hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5"
                    >
                      Start Using AI Assistant
                    </Link>
                  ) : (
                    <button
                      onClick={() => setIsLoginModalOpen(true)}
                      className="rounded-xl bg-white px-8 py-4 text-base font-semibold text-primary-700 shadow-lg hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5"
                    >
                      Get Started Now
                    </button>
                  )}
                  <Link
                    href="/docs"
                    className="text-base font-semibold text-slate-100 hover:text-white transition-colors flex items-center gap-2"
                  >
                    Learn more <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Decorative elements */}
            <div className="absolute -top-24 right-0 -z-10 transform-gpu blur-3xl" aria-hidden="true">
              <div className="aspect-[1404/767] w-[87.75rem] bg-gradient-to-r from-primary-500 to-primary-400 opacity-25" />
            </div>
            <div className="absolute -bottom-24 left-0 -z-10 transform-gpu blur-3xl" aria-hidden="true">
              <div className="aspect-[1155/678] w-[72.1875rem] bg-gradient-to-l from-primary-500 to-primary-400 opacity-25" />
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white dark:bg-slate-800/90 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700">
          <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between">
            <div className="flex justify-center space-x-6 md:order-2">
              <a href="#" className="text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400">
                Terms
              </a>
              <a href="#" className="text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400">
                Privacy
              </a>
              <a href="#" className="text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400">
                Contact
              </a>
            </div>
            <div className="mt-8 md:order-1 md:mt-0">
              <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                &copy; {new Date().getFullYear()} CrustData. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </main>

      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </div>
  );
}

const features = [
  {
    name: 'Natural Language Processing',
    description: 'Interact with your data using natural language queries. Our AI understands your questions and provides clear, actionable insights.',
    Icon: ChatBubbleLeftIcon,
  },
  {
    name: 'Advanced Analytics',
    description: 'Get deep insights into your data with advanced analytics capabilities. Visualize trends, patterns, and correlations effortlessly.',
    Icon: ChartBarIcon,
  },
  {
    name: 'Real-time Collaboration',
    description: 'Work together with your team in real-time. Share insights, collaborate on analysis, and make data-driven decisions together.',
    Icon: UsersIcon,
  },
];