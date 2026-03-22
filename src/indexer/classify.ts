import path from 'node:path'

/**
 * Represents the classification of a legacy file —
 * whether it belongs to an app or a package, and which one.
 */
export interface FileClassification {
  app: string | null
  package: string | null
}

/**
 * Classifies a legacy file based on its path relative to the legacy root.
 * Determines whether it belongs to an app (apps/*) or a package (packages/*).
 *
 * @param filePath - Absolute path to the file
 * @param legacyRoot - Absolute path to the legacy project root
 * @returns Classification with app and package fields
 */
export function classify(
  filePath: string,
  legacyRoot: string
): FileClassification {
  const relative = path.relative(legacyRoot, filePath)
  const parts = relative.split(path.sep)

  if (parts[0] === 'apps' && parts[1]) {
    return { app: parts[1], package: null }
  }

  if (parts[0] === 'packages' && parts[1]) {
    return { app: null, package: parts[1] }
  }

  return { app: null, package: null }
}
