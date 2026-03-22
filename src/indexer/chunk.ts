/**
 * Maximum number of characters per chunk.
 * nomic-embed-text handles up to ~8192 tokens — 3000 chars is a safe limit.
 */
const MAX_CHUNK_SIZE = 3000

/**
 * Overlap between chunks in characters.
 * Preserves context at chunk boundaries.
 */
const CHUNK_OVERLAP = 200

/**
 * Splits file content into overlapping chunks for embedding.
 * Small files are returned as a single chunk.
 *
 * @param content - Raw file content
 * @returns Array of text chunks
 */
export function chunk(content: string): string[] {
  if (content.length <= MAX_CHUNK_SIZE) {
    return [content]
  }

  const chunks: string[] = []
  let start = 0

  while (start < content.length) {
    const end = Math.min(start + MAX_CHUNK_SIZE, content.length)
    chunks.push(content.slice(start, end))
    start += MAX_CHUNK_SIZE - CHUNK_OVERLAP
  }

  return chunks
}
