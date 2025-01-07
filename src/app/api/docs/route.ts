/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import fs from 'fs/promises';
import path from 'path';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    // Fetch docs from Supabase
    const { data: docs, error } = await supabase
      .from('docs')
      .select('id, title, content, order, created_at, updated_at')
      .order('order', { ascending: true });

    if (error) {
      console.error('Error fetching docs:', error);
      return NextResponse.json(
        { error: 'Failed to fetch docs' },
        { status: 500 }
      );
    }

    return NextResponse.json({ sections: docs });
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
      .select()
      .single();

    if (error) {
      console.error('Error creating doc:', error);
      return NextResponse.json(
        { error: 'Failed to create doc' },
        { status: 500 }
      );
    }

    // Save the markdown file in the docs directory
    try {
      // Create a filename from the title (sanitize it first)
      const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const filename = `${sanitizedTitle}.md`;
      const docsDir = path.join(process.cwd(), 'docs');
      
      // Create docs directory if it doesn't exist
      await fs.mkdir(docsDir, { recursive: true });
      
      // Write the file
      await fs.writeFile(path.join(docsDir, filename), content, 'utf-8');
    } catch (fsError) {
      console.error('Error saving markdown file:', fsError);
      // Delete the doc from Supabase if file save fails
      await supabase.from('docs').delete().eq('id', doc.id);
      return NextResponse.json(
        { error: 'Failed to save markdown file' },
        { status: 500 }
      );
    }

    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    console.error('Error in create doc API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 