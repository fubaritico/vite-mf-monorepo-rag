import fs from 'node:fs/promises'
import path from 'node:path'

import { MongoClient } from 'mongodb'
import ollama from 'ollama'
import 'dotenv/config'

const MONGODB_URI = process.env.MONGODB_URI!
const LEGACY_PATH = process.env.LEGACY_PATH!
const TEST_FILE = 'packages/http-client/src/index.ts'

/**
 * Generates a vector embedding for the given text using nomic-embed-text via Ollama.
 *
 * @param text - The raw text content to embed
 * @returns A vector of 768 floating point numbers
 */
async function embed(text: string): Promise<number[]> {
  const response = await ollama.embed({
    model: 'nomic-embed-text',
    input: text,
  })
  return response.embeddings[0]
}

/**
 * End-to-end pipeline test:
 * 1. Connects to MongoDB Atlas
 * 2. Reads a single legacy file
 * 3. Generates an embedding via Ollama
 * 4. Inserts the document into the legacy_chunks collection
 */
async function main() {
  const client = new MongoClient(MONGODB_URI)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const collection = client.db('rag').collection('legacy_chunks')

    const filePath = path.join(LEGACY_PATH, TEST_FILE)
    const content = await fs.readFile(filePath, 'utf-8')
    console.log(`✅ Read file: ${TEST_FILE}`)

    const embedding = await embed(content)
    console.log(`✅ Generated embedding: ${embedding.length} dimensions`)

    /**
     * Document structure stored in MongoDB.
     * - filePath: relative path from the legacy root
     * - package: name of the package (null for apps)
     * - app: name of the app (null for packages)
     * - content: raw file content used for context retrieval
     * - embedding: vector representation of the content
     * - indexedAt: timestamp of indexing
     */
    const doc = {
      filePath: TEST_FILE,
      package: 'http-client',
      app: null,
      content,
      embedding,
      indexedAt: new Date(),
    }

    await collection.insertOne(doc)
    console.log('✅ Document inserted into MongoDB')
  } finally {
    await client.close()
  }
}

await main()
