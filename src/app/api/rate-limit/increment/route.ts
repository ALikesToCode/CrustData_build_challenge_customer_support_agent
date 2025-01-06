import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { fingerprint } = data;

    if (!fingerprint) {
      return NextResponse.json(
        { error: 'Fingerprint is required' },
        { status: 400 }
      );
    }

    const now = new Date();
    const resetTime = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    // Use upsert to handle both insert and update in one operation
    const { data: rateLimit, error } = await supabase
      .from('rate_limits')
      .upsert(
        {
          key: fingerprint,
          count: 1,
          reset_at: resetTime
        },
        {
          onConflict: 'key',
          // If exists, increment count if not expired, or reset if expired
          defaultOptions: { returning: 'representation' }
        }
      )
      .select()
      .single();

    if (error) throw error;

    // If existing record, check reset time and update accordingly
    if (rateLimit && now >= new Date(rateLimit.reset_at)) {
      const { data: resetLimit, error: resetError } = await supabase
        .from('rate_limits')
        .update({
          count: 1,
          reset_at: resetTime
        })
        .eq('key', fingerprint)
        .select()
        .single();

      if (resetError) throw resetError;

      return NextResponse.json({
        remaining: 24,
        total: 25,
        isLimited: false
      });
    }

    // If rate limited
    if (rateLimit && rateLimit.count >= 25) {
      return NextResponse.json(
        {
          remaining: 0,
          total: 25,
          isLimited: true
        },
        { status: 429 }
      );
    }

    // Increment count
    const { data: updatedLimit, error: updateError } = await supabase
      .from('rate_limits')
      .update({
        count: (rateLimit?.count || 0) + 1
      })
      .eq('key', fingerprint)
      .select()
      .single();

    if (updateError) throw updateError;

    const remaining = Math.max(0, 25 - (updatedLimit?.count || 0));
    return NextResponse.json({
      remaining,
      total: 25,
      isLimited: remaining <= 0
    });
  } catch (error) {
    console.error('Error in rate limit increment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 