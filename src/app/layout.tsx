import './globals.css'
import { Inter } from 'next/font/google'
import { ThemeProvider } from './providers'
import { AuthProvider } from '@/contexts/AuthContext'
import ClientLayout from './client-layout'
import { Metadata } from 'next'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Crustdata API Assistant',
  description: 'An AI-powered assistant for Crustdata API documentation and support',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full">
      <body className={`${inter.className} min-h-full w-full bg-slate-50 dark:bg-slate-900`} suppressHydrationWarning>
        <AuthProvider>
          <ThemeProvider>
            <ClientLayout>
              {children}
            </ClientLayout>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
