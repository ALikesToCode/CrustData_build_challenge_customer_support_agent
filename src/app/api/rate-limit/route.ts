/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { fingerprint } = data;

    if (!fingerprint) {
      return NextResponse.json(
        { error: 'Fingerprint is required' },
        { status: 400 }
      );
    }

    const { data: rateLimit, error } = await supabase
      .from('rate_limits')
      .select()
      .eq('key', fingerprint)
      .single();

    if (error) {
      return NextResponse.json({
        remaining: 25,
        total: 25,
        isLimited: false
      });
    }

    const now = new Date();
    if (now >= new Date(rateLimit.reset_at)) {
      return NextResponse.json({
        remaining: 25,
        total: 25,
        isLimited: false
      });
    }

    const remaining = Math.max(0, 25 - rateLimit.count);
    return NextResponse.json({
      remaining,
      total: 25,
      isLimited: remaining <= 0
    });
  } catch (error) {
    console.error('Error in rate limit check:', error);
    return NextResponse.json({
      remaining: 25,
      total: 25,
      isLimited: false
    });
  }
} 