/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { message, api_key = 'use_env' } = await request.json();

    // Forward the request to the Python backend
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        message, 
        api_key,
      }),
    });

    // Handle streaming response
    const headers = new Headers(response.headers);
    headers.set('Content-Type', 'text/event-stream');
    headers.set('Cache-Control', 'no-cache');
    headers.set('Connection', 'keep-alive');

    return new Response(response.body, {
      headers,
      status: response.status,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 