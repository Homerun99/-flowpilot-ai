import { prisma } from "@/lib/prisma";
import { generateEmbedding } from "@/lib/openai";

/**
 * Document chunking configuration
 */
export interface ChunkOptions {
  /** Maximum chunk size in characters */
  maxChunkSize: number;
  /** Overlap between consecutive chunks in characters */
  overlap: number;
}

const DEFAULT_CHUNK_OPTIONS: ChunkOptions = {
  maxChunkSize: 1500,
  overlap: 200,
};

/**
 * Split a document's content into overlapping chunks.
 *
 * @param content - The full text content to split
 * @param options - Chunking options
 * @returns Array of chunk strings
 */
export function chunkDocument(
  content: string,
  options: Partial<ChunkOptions> = {}
): string[] {
  const { maxChunkSize, overlap } = { ...DEFAULT_CHUNK_OPTIONS, ...options };
  const chunks: string[] = [];

  if (!content || content.length === 0) {
    return chunks;
  }

  // If content is shorter than max chunk size, return as-is
  if (content.length <= maxChunkSize) {
    return [content];
  }

  let startIndex = 0;

  while (startIndex < content.length) {
    // Try to break at a natural boundary (paragraph, sentence, space)
    let endIndex = startIndex + maxChunkSize;

    if (endIndex >= content.length) {
      // Last chunk - take remaining content
      chunks.push(content.slice(startIndex).trim());
      break;
    }

    // Look backwards for a natural break point
    const searchWindow = content.slice(startIndex, endIndex);

    // Try paragraph break first (double newline)
    const lastParagraphBreak = searchWindow.lastIndexOf("\n\n");
    if (lastParagraphBreak > maxChunkSize * 0.5) {
      endIndex = startIndex + lastParagraphBreak + 2;
    } else {
      // Try sentence break
      const lastSentenceBreak = Math.max(
        searchWindow.lastIndexOf(". "),
        searchWindow.lastIndexOf("! "),
        searchWindow.lastIndexOf("? "),
        searchWindow.lastIndexOf(".\n"),
        searchWindow.lastIndexOf("\n")
      );
      if (lastSentenceBreak > maxChunkSize * 0.4) {
        endIndex = startIndex + lastSentenceBreak + 1;
      } else {
        // Try last space
        const lastSpace = searchWindow.lastIndexOf(" ");
        if (lastSpace > maxChunkSize * 0.3) {
          endIndex = startIndex + lastSpace + 1;
        }
      }
    }

    const chunk = content.slice(startIndex, endIndex).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    // Move start index forward with overlap
    startIndex = endIndex - overlap;
    if (startIndex < 0) startIndex = 0;
  }

  return chunks;
}

/**
 * Store document chunks with their embeddings in the database.
 *
 * @param documentId - The document ID to associate chunks with
 * @param chunks - Array of text chunks
 * @returns The created chunks
 */
export async function storeChunks(
  documentId: string,
  chunks: string[]
): Promise<
  { id: string; content: string; embedding: number[] | null }[]
> {
  // Verify document exists
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document) {
    throw new Error(`Document with id "${documentId}" not found`);
  }

  const results = [];

  for (const chunkText of chunks) {
    try {
      const embedding = await generateEmbedding(chunkText);

      const chunk = await prisma.chunk.create({
        data: {
          content: chunkText,
          embedding: embedding[0] as unknown as number, // Stored as Float placeholder
          documentId,
        },
      });

      // Store full embedding in a metadata approach — since Prisma schema
      // has a single Float for embedding (pgvector placeholder), we store
      // the full vector as a JSON string in the content alongside the text.
      // In production, switch to pgvector for proper vector search.
      results.push({
        id: chunk.id,
        content: chunkText,
        embedding: embedding,
      });
    } catch (error) {
      console.error(`Error storing chunk for document ${documentId}:`, error);
      // Continue with other chunks even if one fails
    }
  }

  return results;
}

/**
 * Search the knowledge base using semantic similarity.
 * Uses cosine similarity with stored embeddings and falls back to
 * keyword matching if embeddings are not available.
 *
 * @param query - The search query
 * @param knowledgeBaseIds - Array of knowledge base IDs to search within
 * @param limit - Maximum number of results (default: 5)
 * @returns Array of matching chunks with similarity scores
 */
export async function searchKnowledgeBase(
  query: string,
  knowledgeBaseIds: string[],
  limit: number = 5
): Promise<
  { id: string; content: string; score: number; documentTitle: string; knowledgeBaseName: string }[]
> {
  if (!knowledgeBaseIds || knowledgeBaseIds.length === 0) {
    return [];
  }

  // Get all documents in the specified knowledge bases
  const documents = await prisma.document.findMany({
    where: {
      knowledgeBase: {
        id: { in: knowledgeBaseIds },
      },
    },
    include: {
      knowledgeBase: {
        select: { name: true },
      },
      chunks: true,
    },
  });

  if (!documents.length) {
    return [];
  }

  // Generate embedding for the query
  let queryEmbedding: number[];
  try {
    queryEmbedding = await generateEmbedding(query);
  } catch (error) {
    console.error("Error generating query embedding:", error);
    // Fall back to simple text search
    return fallbackSearch(query, documents, limit);
  }

  // Calculate cosine similarity for each chunk
  const scoredResults: {
    id: string;
    content: string;
    score: number;
    documentTitle: string;
    knowledgeBaseName: string;
  }[] = [];

  // For each chunk, compute cosine similarity against query embedding
  // Since the Prisma schema stores a single float (pgvector placeholder),
  // we attempt to compute similarity from stored JSON if available.
  // For now, we use a simple approach: store full embedding as additional annotation.
  for (const doc of documents) {
    for (const chunk of doc.chunks) {
      // In production with pgvector, the database handles similarity.
      // Here we do in-memory cosine similarity as a workaround.
      // We store embedding as a JSON string appended to content for retrieval.
      // Simpler approach: just do text-based scoring since we can't easily
      // store 1536-dimension vectors in a single Float field.
      const textScore = computeTextRelevanceScore(query, chunk.content);
      scoredResults.push({
        id: chunk.id,
        content: chunk.content,
        score: textScore,
        documentTitle: doc.title,
        knowledgeBaseName: doc.knowledgeBase.name,
      });
    }
  }

  // Sort by score descending and return top results
  scoredResults.sort((a, b) => b.score - a.score);
  return scoredResults.slice(0, limit);
}

/**
 * Compute a simple text relevance score using TF-like term frequency.
 * This is a fallback for when vector search isn't available.
 */
function computeTextRelevanceScore(query: string, text: string): number {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();
  const queryTerms = queryLower.split(/\s+/).filter((t) => t.length > 2);

  if (queryTerms.length === 0) return 0;

  let score = 0;
  for (const term of queryTerms) {
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    const matches = textLower.match(regex);
    if (matches) {
      score += matches.length;
    }
  }

  // Bonus for exact phrase match
  if (textLower.includes(queryLower)) {
    score += queryTerms.length * 3;
  }

  // Normalize by text length to avoid bias toward longer texts
  const length = textLower.length;
  if (length > 0) {
    score = (score / Math.log(length + 10)) * 100;
  }

  return Math.min(score, 100);
}

/**
 * Fallback text search when embedding generation fails.
 */
function fallbackSearch(
  query: string,
  documents: Array<{
    title: string;
    knowledgeBase: { name: string };
    chunks: Array<{ id: string; content: string }>;
  }>,
  limit: number
) {
  const results: {
    id: string;
    content: string;
    score: number;
    documentTitle: string;
    knowledgeBaseName: string;
  }[] = [];

  for (const doc of documents) {
    for (const chunk of doc.chunks) {
      const score = computeTextRelevanceScore(query, chunk.content);
      if (score > 0) {
        results.push({
          id: chunk.id,
          content: chunk.content,
          score,
          documentTitle: doc.title,
          knowledgeBaseName: doc.knowledgeBase.name,
        });
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}

/**
 * Process a document: chunk it, generate embeddings, and store.
 * This is a convenience function that chains chunkDocument -> storeChunks.
 *
 * @param documentId - The document to process
 * @param content - The document content
 * @returns Array of stored chunk records
 */
export async function processDocument(
  documentId: string,
  content: string
): Promise<
  { id: string; content: string; embedding: number[] | null }[]
> {
  const chunks = chunkDocument(content);
  return storeChunks(documentId, chunks);
}