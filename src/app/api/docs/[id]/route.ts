/* eslint-disable */
// @ts-nocheck
import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: Request,
  context: { params: { id: string } }
): Promise<Response> {
  try {
    const { id } = context.params;
    const dirPath = path.join(process.cwd(), 'docs', id);
    
    // Check if directory exists
    try {
      await fs.access(dirPath);
    } catch {
      return NextResponse.json({ error: 'Documentation section not found' }, { status: 404 });
    }

    // Read all files in the directory
    const files = await fs.readdir(dirPath);
    const mdFiles = files.filter(file => file.endsWith('.md'));

    // Read and parse each file
    const pages = await Promise.all(
      mdFiles.map(async (file) => {
        const content = await fs.readFile(path.join(dirPath, file), 'utf-8');
        const pageName = file.replace('.md', '');
        return {
          id,
          page: pageName,
          content,
        };
      })
    );

    return NextResponse.json({ pages });
  } catch (error) {
    console.error('Error loading documentation pages:', error);
    return NextResponse.json(
      { error: 'Failed to load documentation pages' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: { id: string } }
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

    const { id } = context.params;
    const dirPath = path.join(process.cwd(), 'docs', id);

    // Check if directory exists
    try {
      await fs.access(dirPath);
    } catch {
      return NextResponse.json({ error: 'Documentation section not found' }, { status: 404 });
    }

    // Remove the directory and all its contents recursively
    await fs.rm(dirPath, { recursive: true });

    return NextResponse.json({
      success: true,
      message: 'Documentation section deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting documentation section:', error);
    return NextResponse.json(
      { error: 'Failed to delete documentation section' },
      { status: 500 }
    );
  }
} 