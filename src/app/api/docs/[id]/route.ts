/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Cache for storing docs
interface DocCache {
  data: any;
  timestamp: number;
}

const docCache: Record<string, DocCache> = {};
const CACHE_DURATION = 60000; // 1 minute in milliseconds

type RouteParams = {
  params: {
    id: string;
  };
  searchParams: { [key: string]: string | string[] | undefined };
};

export async function GET(
  request: Request,
  context: RouteParams
) {
  try {
    const { id } = context.params;

    // Check cache first
    const now = Date.now();
    const cached = docCache[id];
    if (cached && (now - cached.timestamp < CACHE_DURATION)) {
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          'Content-Type': 'application/json',
        }
      });
    }

    const supabase = createRouteHandlerClient({ cookies });
    
    // Fetch doc from Supabase with optimized query
    const { data: doc, error } = await supabase
      .from('docs')
      .select('id, title, content, order, created_at, updated_at')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch documentation' },
        { status: 500 }
      );
    }

    if (!doc) {
      return NextResponse.json(
        { error: 'Documentation not found' },
        { status: 404 }
      );
    }

    // Format response
    const response = {
      content: doc.content,
      title: doc.title,
      id: doc.id,
      order: doc.order,
      created_at: doc.created_at,
      updated_at: doc.updated_at
    };

    // Update cache
    docCache[id] = {
      data: response,
      timestamp: now
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'Content-Type': 'application/json',
      }
    });
  } catch (error) {
    console.error('Error loading documentation:', error);
    return NextResponse.json(
      { error: 'Failed to load documentation' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const { id } = context.params;
    const supabase = createRouteHandlerClient({ cookies });

    // Delete the doc
    const { error } = await supabase
      .from('docs')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { error: 'Failed to delete documentation' },
        { status: 500 }
      );
    }

    // Invalidate cache
    delete docCache[id];

    return NextResponse.json({
      success: true,
      message: 'Documentation deleted successfully'
    }, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json',
      }
    });
  } catch (error) {
    console.error('Error deleting documentation:', error);
    return NextResponse.json(
      { error: 'Failed to delete documentation' },
      { status: 500 }
    );
  }
} 