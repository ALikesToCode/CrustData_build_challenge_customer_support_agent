import OpenAI from 'openai';
import { createHash } from 'crypto';

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required');
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generateEmbedding(text: string) {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });

  return response.data[0].embedding;
}

// Generate a deterministic ID for a document
export function generateDocId(filePath: string, content: string): string {
  const hash = createHash('sha256');
  hash.update(`${filePath}:${content}`);
  return hash.digest('hex').slice(0, 16); // Use first 16 chars of hash
}

// Split text into chunks that are appropriate for embedding
export function splitIntoChunks(text: string, maxChunkLength: number = 1000): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  
  let currentChunk = '';
  
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChunkLength && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = '';
    }
    currentChunk += (currentChunk ? ' ' : '') + sentence;
  }
  
  if (currentChunk.length > 0) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
} 