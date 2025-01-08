import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    const { data: chats, error } = await supabase
      .from('chats')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ chats });
  } catch (error) {
    console.error('Error fetching chats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chats' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { title } = await request.json();

    // If no title provided, get it from Python backend
    let finalTitle = title;
    if (!title || title === 'New Conversation') {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/chat/title`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: 'Start of conversation' }),
      });
      
      if (response.ok) {
        const data = await response.json();
        finalTitle = data.title;
      }
    }

    const { data: chat, error } = await supabase
      .from('chats')
      .insert([{ title: finalTitle }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ chat });
  } catch (error) {
    console.error('Error creating chat:', error);
    return NextResponse.json(
      { error: 'Failed to create chat' },
      { status: 500 }
    );
  }
} 