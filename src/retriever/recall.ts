import { MongoClient } from 'mongodb'
import ollama from 'ollama'

/**
 * A single chunk returned by the recall function.
 */
export interface RecallResult {
  filePath: string
  package: string | null
  app: string | null
  chunkIndex: number
  content: string
  score: number
}

/**
 * Options for the recall function.
 */
export interface RecallOptions {
  /** Maximum number of results to return. Defaults to 5. */
  limit?: number
  /** Filter by package name (e.g. 'http-client') */
  package?: string
  /** Filter by app name (e.g. 'home') */
  app?: string
}

/**
 * Embeds a query and performs a vector search in MongoDB Atlas.
 *
 * @param query - Natural language query
 * @param client - Connected MongoClient instance
 * @param options - Optional filters and result limit
 * @returns Top matching chunks ranked by semantic similarity
 */
export async function recall(
  query: string,
  client: MongoClient,
  options: RecallOptions = {}
): Promise<RecallResult[]> {
  const { limit = 5, package: pkg, app } = options

  const response = await ollama.embed({
    model: 'nomic-embed-text',
    input: query,
  })
  const embedding = response.embeddings[0]

  const filter: Record<string, string> = {}
  if (pkg) filter['package'] = pkg
  if (app) filter['app'] = app

  const pipeline = [
    {
      $vectorSearch: {
        index: 'vector_index',
        path: 'embedding',
        queryVector: embedding,
        numCandidates: limit * 10,
        limit,
        ...(Object.keys(filter).length > 0 && { filter }),
      },
    },
    {
      $project: {
        _id: 0,
        filePath: 1,
        package: 1,
        app: 1,
        chunkIndex: 1,
        content: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ]

  const collection = client.db('rag').collection('legacy_chunks')
  const results = await collection.aggregate(pipeline).toArray()

  return results as RecallResult[]
}
