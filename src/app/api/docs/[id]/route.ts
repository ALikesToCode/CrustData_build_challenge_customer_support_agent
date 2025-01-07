import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

interface DocData {
  title: string;
  content: string;
  order?: number;
  path?: string;
}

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

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Fetch doc from Supabase
    const { data: doc, error } = await supabase
      .from('docs')
      .select('id, title, content, order, created_at, updated_at')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching doc:', error);
      return new NextResponse(JSON.stringify({ error: 'Failed to fetch doc' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new NextResponse(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error loading documentation page:', error);
    return NextResponse.json(
      { error: 'Failed to load documentation page' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null;
    if (!session?.user?.isAdmin) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await request.json() as DocData;
    const { id } = params;

    // Update doc in Supabase
    const { data: doc, error } = await supabase
      .from('docs')
      .update({
        title: data.title,
        content: data.content,
        order: data.order,
        path: data.path,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating doc:', error);
      return new NextResponse(JSON.stringify({ error: 'Failed to update doc' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new NextResponse(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in update doc API:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null;
    if (!session?.user?.isAdmin) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { title, content, order } = await request.json();

    // Get the current document to find its title
    const { data: currentDoc, error: fetchError } = await supabase
      .from('docs')
      .select('title')
      .eq('id', params.id)
      .single();

    if (fetchError) {
      console.error('Error fetching current doc:', fetchError);
      return new NextResponse(JSON.stringify({ error: 'Failed to fetch current doc' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Update doc in Supabase
    const { data: doc, error } = await supabase
      .from('docs')
      .update({ 
        title, 
        content, 
        order,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating doc:', error);
      return new NextResponse(JSON.stringify({ error: 'Failed to update doc' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Update the markdown file
    try {
      const docsDir = path.join(process.cwd(), 'docs');
      
      // Delete the old file if the title has changed
      if (currentDoc && currentDoc.title !== title) {
        const oldSanitizedTitle = currentDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const oldFilename = `${oldSanitizedTitle}.md`;
        try {
          await fs.unlink(path.join(docsDir, oldFilename));
        } catch (unlinkError) {
          console.error('Error deleting old file:', unlinkError);
          // Continue even if old file deletion fails
        }
      }

      // Create the new file
      const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const filename = `${sanitizedTitle}.md`;
      await fs.writeFile(path.join(docsDir, filename), content, 'utf-8');
    } catch (fsError) {
      console.error('Error updating markdown file:', fsError);
      return new NextResponse(JSON.stringify({ error: 'Failed to update markdown file' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new NextResponse(JSON.stringify(doc), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in update doc API:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user is authenticated and is admin
    const session = await getServerSession(authOptions);
    if (!session?.user || !(session.user as SessionUser).isAdmin) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get the document title before deleting
    const { data: doc, error: fetchError } = await supabase
      .from('docs')
      .select('title')
      .eq('id', params.id)
      .single();

    if (fetchError) {
      console.error('Error fetching doc:', fetchError);
      return new NextResponse(JSON.stringify({ error: 'Failed to fetch doc' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Delete from Supabase
    const { error } = await supabase
      .from('docs')
      .delete()
      .eq('id', params.id);

    if (error) {
      console.error('Error deleting doc:', error);
      return new NextResponse(JSON.stringify({ error: 'Failed to delete doc' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Delete the markdown file
    try {
      if (doc) {
        const sanitizedTitle = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const filename = `${sanitizedTitle}.md`;
        const filePath = path.join(process.cwd(), 'docs', filename);
        await fs.unlink(filePath);
      }
    } catch (fsError) {
      console.error('Error deleting markdown file:', fsError);
      // Continue even if file deletion fails
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error in delete doc API:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
} 