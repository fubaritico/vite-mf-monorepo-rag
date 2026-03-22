import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Directories to exclude from indexing.
 * These are build artifacts, dependencies, or irrelevant folders.
 */
const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '__mf__temp',
  '.netlify',
  'scripts',
  '.git',
  '.idea',
  '.husky',
  '.github',
  '.claude',
  '.agent-workspace',
])

/**
 * File names to exclude from indexing regardless of extension.
 */
const IGNORED_FILES = new Set(['vitest.config.ts', 'vitest.setup.ts'])

/**
 * Extensions to index.
 */
const INDEXED_EXTENSIONS = new Set(['.ts', '.tsx', '.md'])

/**
 * Returns true if the file should be excluded based on its name or extension.
 *
 * @param fileName - The base name of the file
 * @returns Whether the file should be ignored
 */
function shouldIgnoreFile(fileName: string): boolean {
  if (IGNORED_FILES.has(fileName)) return true

  const ext = path.extname(fileName)
  if (!INDEXED_EXTENSIONS.has(ext)) return true

  if (fileName.endsWith('.test.ts')) return true
  if (fileName.endsWith('.spec.ts')) return true
  if (fileName.endsWith('.d.ts')) return true
  if (fileName.startsWith('.env')) return true

  return false
}

/**
 * Recursively walks a directory and returns all indexable file paths.
 *
 * @param dir - Absolute path to the directory to walk
 * @returns List of absolute file paths to index
 */
export async function walk(dir: string): Promise<string[]> {
  const results: string[] = []
  const entries = await fs.readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.isDirectory()) continue
    if (IGNORED_DIRS.has(entry.name)) continue

    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      const nested = await walk(fullPath)
      results.push(...nested)
    } else if (entry.isFile()) {
      if (!shouldIgnoreFile(entry.name)) {
        results.push(fullPath)
      }
    }
  }

  return results
}
