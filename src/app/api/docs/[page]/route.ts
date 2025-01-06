import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { page: string } }
) {
  try {
    const { page } = params;
    const filePath = path.join(process.cwd(), 'docs', `${page}.md`);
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
  request: NextRequest,
  { params }: { params: { page: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.is_admin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { page } = params;
    const content = await request.text();
    const filePath = path.join(process.cwd(), 'docs', `${page}.md`);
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