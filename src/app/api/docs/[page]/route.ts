import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function GET(
  request: Request,
  { params }: { params: { page: string } }
) {
  try {
    const { page } = params;
    const docsDir = path.join(process.cwd(), 'docs');
    const filePath = path.join(docsDir, `${page}.md`);

    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/markdown',
        },
      });
    } catch (error) {
      // If file doesn't exist, return a helpful message
      return new NextResponse(
        '# Documentation Not Found\n\nSorry, this documentation page could not be found. Please check the URL or contact support.',
        {
          status: 404,
          headers: {
            'Content-Type': 'text/markdown',
          },
        }
      );
    }
  } catch (error) {
    console.error('Error serving documentation:', error);
    return new NextResponse(
      '# Error\n\nAn error occurred while loading the documentation. Please try again later.',
      {
        status: 500,
        headers: {
          'Content-Type': 'text/markdown',
        },
      }
    );
  }
} 