import 'dotenv/config'
import * as readline from 'node:readline'

import { MongoClient } from 'mongodb'

import { recall } from '../retriever/recall.js'

const MONGODB_URI = process.env.MONGODB_URI!

/**
 * Writes a JSON-RPC message to stdout.
 */
function writeMessage(message: unknown): void {
  process.stdout.write(JSON.stringify(message) + '\n')
}

/**
 * MCP server exposing the recall() tool to Claude Code.
 * Communicates via stdin/stdout using JSON-RPC 2.0.
 */
async function main() {
  const client = new MongoClient(MONGODB_URI)
  await client.connect()

  const rl = readline.createInterface({
    input: process.stdin,
    terminal: false,
  })

  rl.on('line', async (line) => {
    if (!line.trim()) return

    const message = JSON.parse(line) as {
      jsonrpc: string
      id: number
      method: string
      params?: Record<string, unknown>
    }

    if (message.method === 'initialize') {
      writeMessage({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'rag-legacy', version: '1.0.0' },
        },
      })
      return
    }

    if (message.method === 'notifications/initialized') {
      return
    }

    if (message.method === 'tools/list') {
      writeMessage({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          tools: [
            {
              name: 'recall',
              description:
                'Semantically search the vite-mf-monorepo legacy codebase. Use this when you need to find how something was implemented in the legacy project — components, hooks, patterns, API calls, token refresh, routing, etc.',
              inputSchema: {
                type: 'object',
                properties: {
                  query: {
                    type: 'string',
                    description:
                      'Natural language description of what you are looking for',
                  },
                  limit: {
                    type: 'number',
                    description:
                      'Maximum number of results to return (default: 5)',
                  },
                  package: {
                    type: 'string',
                    description:
                      'Filter by package name (e.g. http-client, shared, ui)',
                  },
                  app: {
                    type: 'string',
                    description: 'Filter by app name (e.g. home, media)',
                  },
                },
                required: ['query'],
              },
            },
          ],
        },
      })
      return
    }

    if (message.method === 'tools/call') {
      const params = message.params as {
        name: string
        arguments: {
          query: string
          limit?: number
          package?: string
          app?: string
        }
      }

      if (params.name === 'recall') {
        const { query, limit, package: pkg, app } = params.arguments
        const results = await recall(query, client, {
          limit,
          package: pkg,
          app,
        })

        const text = results
          .map(
            (r) =>
              `[${r.filePath}] (score: ${r.score.toFixed(3)})\n${r.content}`
          )
          .join('\n\n---\n\n')

        writeMessage({
          jsonrpc: '2.0',
          id: message.id,
          result: {
            content: [{ type: 'text', text: text || 'No results found.' }],
          },
        })
        return
      }
    }

    writeMessage({
      jsonrpc: '2.0',
      id: message.id,
      error: { code: -32601, message: 'Method not found' },
    })
  })
}

await main()
