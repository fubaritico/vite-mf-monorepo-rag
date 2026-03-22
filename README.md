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

## Structure
```
src/
  index.ts        # entry point
  indexer/        # legacy indexing scripts
  retriever/      # semantic recall logic
  mcp/            # MCP server exposing recall() to Claude Code
```

## Indexed projects

- **Legacy** (`vite-mf-monorepo`) — only project indexed in MongoDB
- **Next** (`nextjs-multizone-tmdb`) — read live by Claude Code, not indexed

## Setup
```bash
pnpm install
cp .env.example .env  # fill in MONGODB_URI
```

## Scripts
```bash
pnpm dev          # run index.ts
pnpm build        # compile TypeScript
pnpm lint         # ESLint
pnpm type-check   # type check without compilation
```

## Sessions

- [x] Session 1 — MongoDB Atlas setup
- [x] Session 2 — Vector Search index + project init
- [ ] Session 3 — Full legacy indexing script
- [ ] Session 4 — MCP server exposing `recall()` to Claude Code

## Re-indexing

Manual — triggered by the user when the legacy codebase changes.
