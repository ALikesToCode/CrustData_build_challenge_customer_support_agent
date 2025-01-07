import { NextRequest, NextResponse } from 'next/server';

declare module 'next/server' {
  interface RouteHandlerContext<T = Record<string, string>> {
    params: T;
  }

  type RouteHandler<T = Record<string, string>> = (
    request: NextRequest | Request,
    context: RouteHandlerContext<T>
  ) => Promise<NextResponse | Response>;
} 