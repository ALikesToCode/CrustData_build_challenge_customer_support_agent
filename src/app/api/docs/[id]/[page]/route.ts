import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

type Props = {
  params: {
    id: string;
    page: string;
  };
  searchParams: { [key: string]: string | string[] | undefined };
};

export async function GET(
  request: Request | NextRequest,
  props: Props
): Promise<Response> {
  try {
    const { id, page } = props.params;
    const filePath = path.join(process.cwd(), 'docs', id, `${page}.md`);
    const content = await fs.readFile(filePath, 'utf-8');
    return new NextResponse(content, {
      headers: { 'Content-Type': 'text/markdown' },
    });
  } catch (error) {
    console.error('Error loading documentation page:', error);
    return NextResponse.json(
      { error: 'Failed to load documentation page' },
      { status: 404 }
    );
  }
}

export async function PUT(
  request: Request | NextRequest,
  props: Props
): Promise<Response> {
  try {
    const session = await getServerSession(authOptions);
    // @ts-expect-error - is_admin is added by our auth configuration
    if (!session?.user?.is_admin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id, page } = props.params;
    const content = await request.text();
    const filePath = path.join(process.cwd(), 'docs', id, `${page}.md`);
    
    // Ensure directory exists
    await fs.mkdir(path.join(process.cwd(), 'docs', id), { recursive: true });
    
    await fs.writeFile(filePath, content, 'utf-8');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving documentation page:', error);
    return NextResponse.json(
      { error: 'Failed to save documentation page' },
      { status: 500 }
    );
  }
} 