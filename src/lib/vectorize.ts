import { Vector } from '@upstash/vector';

if (!process.env.UPSTASH_VECTOR_REST_URL) {
  throw new Error('UPSTASH_VECTOR_REST_URL is required');
}

if (!process.env.UPSTASH_VECTOR_REST_TOKEN) {
  throw new Error('UPSTASH_VECTOR_REST_TOKEN is required');
}

if (!process.env.UPSTASH_VECTOR_INDEX) {
  throw new Error('UPSTASH_VECTOR_INDEX is required');
}

export const vectorClient = new Vector({
  url: process.env.UPSTASH_VECTOR_REST_URL,
  token: process.env.UPSTASH_VECTOR_REST_TOKEN,
});

export interface VectorData {
  id: string;
  values: number[];
  metadata?: Record<string, any>;
}

export async function insertVectors(vectors: VectorData[]) {
  try {
    const index = process.env.UPSTASH_VECTOR_INDEX!;
    const promises = vectors.map(vector => 
      vectorClient.upsert(index, {
        id: vector.id,
        vector: vector.values,
        metadata: vector.metadata
      })
    );
    
    return await Promise.all(promises);
  } catch (error) {
    console.error('Error inserting vectors:', error);
    throw error;
  }
}

export async function queryVectors(
  queryVector: number[],
  options?: {
    topK?: number;
    filter?: Record<string, any>;
    includeVectors?: boolean;
    includeMetadata?: boolean;
  }
) {
  try {
    const index = process.env.UPSTASH_VECTOR_INDEX!;
    const results = await vectorClient.query(index, {
      vector: queryVector,
      topK: options?.topK || 5,
      includeVectors: options?.includeVectors || false,
      includeMetadata: options?.includeMetadata || true,
    });
    
    return results;
  } catch (error) {
    console.error('Error querying vectors:', error);
    throw error;
  }
}

export async function deleteVectors(ids: string[]) {
  try {
    const index = process.env.UPSTASH_VECTOR_INDEX!;
    const promises = ids.map(id => vectorClient.delete(index, id));
    return await Promise.all(promises);
  } catch (error) {
    console.error('Error deleting vectors:', error);
    throw error;
  }
}

export async function resetIndex() {
  try {
    const index = process.env.UPSTASH_VECTOR_INDEX!;
    await vectorClient.reset(index);
  } catch (error) {
    console.error('Error resetting index:', error);
    throw error;
  }
} 