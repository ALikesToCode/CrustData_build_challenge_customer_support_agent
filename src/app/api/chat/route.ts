/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';

export const runtime = 'edge';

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

    // Check if the response is ok
    if (!response.ok) {
      throw new Error(`Backend responded with status ${response.status}`);
    }

    // Ensure we have a readable stream
    if (!response.body) {
      throw new Error('No response body received from backend');
    }

    // Create a TransformStream to handle the streaming
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        const text = decoder.decode(chunk);
        // Forward the chunk as-is
        controller.enqueue(encoder.encode(text));
      },
    });

    // Pipe the response through our transform stream
    const stream = response.body.pipeThrough(transformStream);

    // Return a streaming response
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 