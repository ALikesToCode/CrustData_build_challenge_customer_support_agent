import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface SessionUser {
  id: string;
  email: string;
  isAdmin: boolean;
}

interface Session {
  user: SessionUser;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    // Check if user is authenticated and is admin
    const session = await getServerSession(authOptions) as Session | null;
    if (!session?.user || !session.user.isAdmin) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { orders } = await request.json();

    // Validate input
    if (!Array.isArray(orders) || orders.length === 0) {
      return new NextResponse(JSON.stringify({ error: 'Orders array is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Update orders in Supabase
    const promises = orders.map(({ id, order }) =>
      supabase
        .from('docs')
        .update({ order, updated_at: new Date().toISOString() })
        .eq('id', id)
    );

    const results = await Promise.all(promises);
    const errors = results.filter(result => result.error);

    if (errors.length > 0) {
      console.error('Error updating doc orders:', errors);
      return new NextResponse(JSON.stringify({ error: 'Failed to update doc orders' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error in reorder docs API:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
} 