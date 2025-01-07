import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { headers } from 'next/headers';

// Initialize Supabase client with service role key for admin operations
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    const headersList = headers();
    const authHeader = headersList.get('authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify JWT token
    if (token !== process.env.JWT_SECRET_KEY) {
      return new NextResponse('Invalid token', { status: 401 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('table');
    const query = searchParams.get('query');

    if (!table) {
      return new NextResponse('Table parameter is required', { status: 400 });
    }

    // Perform the database query
    const dbQuery = supabase.from(table).select(query || '*');

    const { data, error } = await dbQuery;

    if (error) {
      console.error('Database error:', error);
      return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const headersList = headers();
    const authHeader = headersList.get('authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify JWT token
    if (token !== process.env.JWT_SECRET_KEY) {
      return new NextResponse('Invalid token', { status: 401 });
    }

    const { table, data } = await request.json();

    if (!table || !data) {
      return new NextResponse('Table and data parameters are required', { status: 400 });
    }

    // Perform the database insert
    const { data: result, error } = await supabase
      .from(table)
      .insert(data)
      .select();

    if (error) {
      console.error('Database error:', error);
      return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Proxy error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
} 