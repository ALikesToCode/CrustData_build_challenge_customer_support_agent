import { NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { NextRequestWithAuth } from 'next-auth/middleware'

export default async function middleware(request: NextRequestWithAuth) {
  const token = await getToken({ req: request })
  const path = request.nextUrl.pathname
  
  // Define protected routes that require authentication
  const isProtectedRoute = path.startsWith('/dashboard') || 
                          path.startsWith('/admin') || 
                          path.startsWith('/profile') ||
                          path.startsWith('/docs/manage')  // Only protect the docs management page
  
  const isAuthPage = path.startsWith('/login')

  // Handle auth pages (login)
  if (isAuthPage) {
    if (token) {
      return NextResponse.redirect(new URL('/', request.url))
    }
    return NextResponse.next()
  }

  // Only check authentication for protected routes
  if (isProtectedRoute && !token) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/profile/:path*',
    '/docs/manage/:path*',  // Add docs management to protected routes
    '/login'
  ],
} 