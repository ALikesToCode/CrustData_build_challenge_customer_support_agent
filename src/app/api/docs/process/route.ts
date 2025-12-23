import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createHash } from 'crypto';

const DOCS_DIR = path.join(process.cwd(), 'docs');

// Initialize R2 Client (using S3 compatible API)
const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  }
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME!;

async function processMarkdownFile(filePath: string): Promise<{ key: string; content: string }> {
  const content = await fs.readFile(filePath, 'utf-8');
  const relativePath = path.relative(DOCS_DIR, filePath);
  // Ensure the key uses forward slashes and doesn't start with one
  const s3Key = `docs/${relativePath.replace(/\\/g, '/')}`;
  
  return {
    key: s3Key,
    content
  };
}

async function findMarkdownFiles(dir: string): Promise<string[]> {
  const files = await fs.readdir(dir, { withFileTypes: true });
  const markdownFiles: string[] = [];

  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      markdownFiles.push(...await findMarkdownFiles(fullPath));
    } else if (file.name.endsWith('.md')) {
      markdownFiles.push(fullPath);
    }
  }

  return markdownFiles;
}

async function uploadToR2(key: string, content: string) {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: content,
    ContentType: 'text/markdown',
    // Add metadata for better organization
    Metadata: {
      'Content-Type': 'text/markdown',
      'Original-Path': key,
      'Last-Modified': new Date().toISOString(),
    }
  });

  try {
    await r2Client.send(command);
    // Return the public URL for the uploaded file
    return `${process.env.R2_PUBLIC_URL}/${key}`;
  } catch (error) {
    console.error(`Error uploading ${key} to R2:`, error);
    throw error;
  }
}

export async function POST() {
  try {
    // Ensure docs directory exists
    try {
      await fs.access(DOCS_DIR);
    } catch {
      return NextResponse.json({ error: 'Docs directory not found' }, { status: 404 });
    }

    // Find all markdown files
    const markdownFiles = await findMarkdownFiles(DOCS_DIR);
    const uploadResults = [];
    
    // Process each file
    for (const filePath of markdownFiles) {
      const { key, content } = await processMarkdownFile(filePath);
      const publicUrl = await uploadToR2(key, content);
      uploadResults.push({
        file: path.relative(DOCS_DIR, filePath),
        key: key,
        url: publicUrl
      });
    }

    return NextResponse.json({
      success: true,
      processed_files: uploadResults,
    });

  } catch (error) {
    console.error('Error processing docs:', error);
    return NextResponse.json(
      { error: 'Failed to process documentation' },
      { status: 500 }
    );
  }
}

// GET endpoint to check processing status
export async function GET() {
  try {
    const files = await findMarkdownFiles(DOCS_DIR);
    return NextResponse.json({
      total_files: files.length,
      files: files.map(f => path.relative(DOCS_DIR, f))
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to get docs status' },
      { status: 500 }
    );
  }
} 