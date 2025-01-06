import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

interface DocSection {
  id: string;
  title: string;
  content: string;
}

async function getDocumentationFiles(): Promise<DocSection[]> {
  const docsDir = path.join(process.cwd(), 'docs');
  const files = await fs.readdir(docsDir);
  const markdownFiles = files.filter(file => file.endsWith('.md'));

  const sections = await Promise.all(
    markdownFiles.map(async (filename) => {
      const filePath = path.join(docsDir, filename);
      const content = await fs.readFile(filePath, 'utf-8');
      const titleMatch = content.match(/^#\s+(.+)$/m);
      const title = titleMatch ? titleMatch[1] : filename.replace('.md', '');
      const id = filename.replace('.md', '');

      return {
        id,
        title,
        content,
      };
    })
  );

  return sections.sort((a, b) => {
    // Always put index first
    if (a.id === 'index') return -1;
    if (b.id === 'index') return 1;
    return a.title.localeCompare(b.title);
  });
}

export async function GET() {
  try {
    const sections = await getDocumentationFiles();
    return NextResponse.json({ sections });
  } catch (error) {
    console.error('Error loading documentation files:', error);
    return NextResponse.json(
      { error: 'Failed to load documentation files' },
      { status: 500 }
    );
  }
} 