/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Cache for storing docs list
let docsCache: any = null;
let lastCacheTime = 0;
const CACHE_DURATION = 60000; // 1 minute in milliseconds

export async function GET() {
  try {
    // Check cache first
    const now = Date.now();
    if (docsCache && (now - lastCacheTime < CACHE_DURATION)) {
      return NextResponse.json(
        { sections: docsCache },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
            'Content-Type': 'application/json',
          }
        }
      );
    }

    const supabase = createRouteHandlerClient({ cookies });

    // Optimize query by selecting only needed fields
    const { data: docs, error } = await supabase
      .from('docs')
      .select('id, title, order, created_at, updated_at')
      .order('order', { ascending: true });

    if (error) {
      console.error('Error fetching docs:', error);
      return NextResponse.json(
        { error: 'Failed to fetch docs' },
        { status: 500 }
      );
    }

    // Update cache
    docsCache = docs || [];
    lastCacheTime = now;

    return NextResponse.json(
      { sections: docs || [] },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          'Content-Type': 'application/json',
        }
      }
    );
  } catch (error) {
    console.error('Error in docs API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    // @ts-expect-error - is_admin is added by our auth configuration
    if (!session?.user?.is_admin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const supabase = createRouteHandlerClient({ cookies });
    const { title, content, order } = await request.json();

    // Validate input
    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    // Create doc in Supabase
    const { data: doc, error } = await supabase
      .from('docs')
      .insert({
        title,
        content,
        order: order || 0,
      })
      .select('id, title, order, created_at, updated_at')
      .single();

    if (error) {
      console.error('Error creating doc:', error);
      return NextResponse.json(
        { error: 'Failed to create doc' },
        { status: 500 }
      );
    }

    // Invalidate cache
    docsCache = null;

    return NextResponse.json(doc, { 
      status: 201,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json',
      }
    });
  } catch (error) {
    console.error('Error in create doc API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 