# vite-mf-monorepo-rag

Local RAG system for semantic recall of the `vite-mf-monorepo` legacy codebase from Claude Code.

## Goal

Allow Claude Code, when working in the Next.js project, to find legacy code and patterns by meaning — not by filename.

## Stack

| Component | Choice |
|---|---|
| Embeddings | nomic-embed-text via Ollama |
| Vector store | MongoDB Atlas M0 (`rag-cluster`) |
| Orchestration | Local MCP server |
| Language | TypeScript |

## Prerequisites

### Ollama

Ollama must be running locally for embedding generation.

1. Download and install from [ollama.com](https://ollama.com)
2. Pull the embedding model:
```bash
ollama pull nomic-embed-text
```

3. Verify it is available:
```bash
ollama list
```

Ollama must be running in the background before executing any indexing or retrieval script.

## Structure
```
src/
  indexer/
    index.ts      # indexing pipeline entry point
    walk.ts       # recursive file walker with ignore rules
    classify.ts   # classifies files as app or package
    chunk.ts      # splits large files into overlapping chunks
  retriever/      # semantic recall logic (session 4)
  mcp/            # MCP server exposing recall() to Claude Code (session 4)
```

## Indexed projects

- **Legacy** (`vite-mf-monorepo`) — only project indexed in MongoDB
- **Next** (`nextjs-multizone-tmdb`) — read live by Claude Code, not indexed

## Indexing rules

**Indexed:** `.ts`, `.tsx`, `.md` — source files and config files

**Ignored:** `node_modules`, `dist`, `__mf__temp`, `.netlify`, `scripts/`, `*.test.ts`, `*.spec.ts`, `*.d.ts`, `*.css`, `*.json`, `*.sh`, `.env*`, `vitest.config.ts`, `vitest.setup.ts`

## Setup
```bash
pnpm install
cp .env.example .env  # fill in MONGODB_URI and LEGACY_PATH
```

## Environment variables

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `LEGACY_PATH` | Absolute path to the `vite-mf-monorepo` root |

## Scripts
```bash
pnpm dev          # run src/index.ts
pnpm index        # run the full legacy indexing pipeline
pnpm build        # compile TypeScript
pnpm lint         # ESLint
pnpm type-check   # type check without compilation
```

## Sessions

- [x] Session 1 — MongoDB Atlas setup
- [x] Session 2 — Vector Search index + project init
- [x] Session 3 — Full legacy indexing pipeline (349 files, 788 chunks)
- [ ] Session 4 — MCP server exposing `recall()` to Claude Code

## Re-indexing

Manual — run `pnpm index` when the legacy codebase changes.
