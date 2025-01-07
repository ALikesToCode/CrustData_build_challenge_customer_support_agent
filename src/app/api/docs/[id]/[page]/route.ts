import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

type RouteSegment = {
  id: string;
  page: string;
};

interface ErrorResponse {
  error: string;
  details?: unknown;
}

const DOCS_BASE_PATH = path.join(process.cwd(), 'docs');

async function getDocumentPath(id: string, page: string): Promise<string> {
  return path.join(DOCS_BASE_PATH, id, `${page}.md`);
}

export async function GET(
  request: Request,
  context: { params: RouteSegment }
): Promise<Response> {
  try {
    const { id, page } = context.params;
    const filePath = await getDocumentPath(id, page);
    
    const content = await fs.readFile(filePath, 'utf-8');
    
    return new NextResponse(content, {
      headers: {
        'Content-Type': 'text/markdown',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=60'
      },
    });
  } catch (error) {
    console.error('[Documentation] Failed to load page:', { id: context.params.id, page: context.params.page, error });
    
    const response: ErrorResponse = {
      error: 'Failed to load documentation page',
      details: process.env.NODE_ENV === 'development' ? error : undefined
    };
    
    return NextResponse.json(response, { status: 404 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: RouteSegment }
): Promise<Response> {
  try {
    const session = await getServerSession(authOptions);
    
    // @ts-expect-error - is_admin is added by our auth configuration
    if (!session?.user?.is_admin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const { id, page } = params;
    const content = await request.text();
    
    if (!content.trim()) {
      return NextResponse.json(
        { error: 'Content cannot be empty' },
        { status: 400 }
      );
    }

    const dirPath = path.join(DOCS_BASE_PATH, id);
    const filePath = await getDocumentPath(id, page);
    
    // Ensure directory exists
    await fs.mkdir(dirPath, { recursive: true });
    
    // Write file atomically by writing to temp file first
    const tempPath = `${filePath}.tmp`;
    await fs.writeFile(tempPath, content, 'utf-8');
    await fs.rename(tempPath, filePath);

    return NextResponse.json({ 
      success: true,
      message: 'Documentation updated successfully'
    });
  } catch (error) {
    console.error('[Documentation] Failed to save page:', { 
      id: params.id, 
      page: params.page,
      error 
    });
    
    const response: ErrorResponse = {
      error: 'Failed to save documentation page',
      details: process.env.NODE_ENV === 'development' ? error : undefined
    };
    
    return NextResponse.json(response, { status: 500 });
  }
}