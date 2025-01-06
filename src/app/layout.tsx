import './globals.css'
import { Inter } from 'next/font/google'
import { ThemeProvider } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Crustdata API Assistant',
  description: 'An AI-powered assistant for Crustdata API documentation and support',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen antialiased`}>
        <ThemeProvider>
          <div className="flex h-screen">
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
