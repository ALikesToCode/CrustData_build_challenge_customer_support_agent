import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Get the pathname of the request (e.g. /, /protected)
  const path = request.nextUrl.pathname

  // Only admin paths require authentication
  const isProtectedPath = path.startsWith('/admin')

  // Public paths that don't require authentication
  const isPublicPath = path === '/login' || path === '/register'

  // Check if user is authenticated
  const authToken = request.cookies.get('auth_token')?.value
  const isAuthenticated = !!authToken

  // If the path is public and user is authenticated,
  // redirect to home page
  if (isPublicPath && isAuthenticated) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  // If the path is protected and user is not authenticated,
  // redirect to login page
  if (isProtectedPath && !isAuthenticated) {
    return NextResponse.redirect(new URL(`/login?redirect=${encodeURIComponent(path)}`, request.url))
  }

  return NextResponse.next()
}

// Configure middleware to only run on specific paths
export const config = {
  matcher: [
    '/admin/:path*',
    '/login',
    '/register'
  ]
} 