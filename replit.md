# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI GPT-5.2 via Replit AI Integrations (no API key required)

## Application: Financial AI (FinTerm)

A production-grade financial AI terminal (`artifacts/financial-ai`) backed by an Express API server (`artifacts/api-server`).

### Features
- **Rule-based safety guard** — blocks insider trading, manipulation, money laundering, reckless queries before hitting the LLM
- **GPT-5.2 pipeline** — single LLM call performs intent classification, entity extraction, agent selection, and structured JSON response
- **6 Financial Agents**: portfolio_health, market_research, investment_strategy, financial_calculator, risk_analysis, general_support
- **SSE streaming** — responses streamed token by token, then rendered as structured cards
- **Persistent conversations** — PostgreSQL-backed chat history with sidebar navigation

### Architecture
- Frontend: React + Vite at `/` (artifacts/financial-ai)
- Backend: Express API at `/api` (artifacts/api-server)
- AI routes: `/api/financial-ai/conversations/*`
- DB tables: `conversations`, `messages`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec (then manually fix `lib/api-zod/src/index.ts` to only export from `./generated/api`)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Important Note on api-zod index.ts

After running codegen, `lib/api-zod/src/index.ts` gets regenerated with two exports that conflict. Always fix it to only export from the Zod schemas:
```typescript
export * from "./generated/api";
```

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
