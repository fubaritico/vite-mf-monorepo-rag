import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'

import { MongoClient } from 'mongodb'
import ollama from 'ollama'

import { chunk } from './chunk.js'
import { classify } from './classify.js'
import { walk } from './walk.js'

const MONGODB_URI = process.env.MONGODB_URI!
const LEGACY_PATH = process.env.LEGACY_PATH!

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
 * Main indexing pipeline:
 * 1. Clears the legacy_chunks collection
 * 2. Walks the legacy codebase
 * 3. Classifies each file (app or package)
 * 4. Chunks and embeds each file
 * 5. Bulk inserts all chunks into MongoDB
 */
async function main() {
  const client = new MongoClient(MONGODB_URI)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const collection = client.db('rag').collection('legacy_chunks')

    // Clear existing index
    await collection.deleteMany({})
    console.log('🗑️  Cleared legacy_chunks')

    // Walk the legacy codebase
    const files = await walk(LEGACY_PATH)
    console.log(`📁 Found ${files.length} files to index`)

    let totalChunks = 0

    for (const filePath of files) {
      const content = await fs.readFile(filePath, 'utf-8')
      const relativePath = path.relative(LEGACY_PATH, filePath)
      const { app, package: pkg } = classify(filePath, LEGACY_PATH)
      const chunks = chunk(content)

      const docs = await Promise.all(
        chunks.map(async (chunkText, i) => ({
          filePath: relativePath,
          package: pkg,
          app,
          chunkIndex: i,
          content: chunkText,
          embedding: await embed(chunkText),
          indexedAt: new Date(),
        }))
      )

      await collection.insertMany(docs)
      totalChunks += docs.length
      console.log(`✅ ${relativePath} — ${docs.length} chunk(s)`)
    }

    console.log(
      `\n🎉 Done — ${files.length} files, ${totalChunks} chunks indexed`
    )
  } finally {
    await client.close()
  }
}

await main()
