# Digital Rubix — Ads Campaigns (MCP Server SaaS for Advertising)

## Overview

Digital Rubix Ads Campaigns is a hosted MCP (Model Context Protocol) server that lets users connect their ad accounts (Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads) and manage them through AI assistants like Claude, ChatGPT, Cursor, and Gemini via natural language.

## Architecture

pnpm monorepo with TypeScript throughout.

| Package | Path | Purpose |
|---|---|---|
| `@workspace/adspirer` | `artifacts/adspirer/` | React + Vite frontend (landing, dashboard, setup, pricing, settings, docs, about, privacy, terms) |
| `@workspace/api-server` | `artifacts/api-server/` | Express 5 API + MCP server (SSE transport) |
| `@workspace/db` | `lib/db/` | Drizzle ORM schema + PostgreSQL client |

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **Frontend**: React + Vite + Tailwind + shadcn/ui + Wouter routing + TanStack Query
- **Auth**: Custom email/password auth with bcryptjs + express-session (session cookie: `dr.sid`, 30-day expiry)
- **API**: Express 5
- **MCP**: `@modelcontextprotocol/sdk` with SSE transport
- **Database**: PostgreSQL + Drizzle ORM
- **Build**: esbuild (backend)

## Authentication

- **No Clerk** — fully custom email/password auth
- Frontend context: `artifacts/adspirer/src/context/auth.tsx` (AuthProvider + useAuth hook)
- Backend routes: `artifacts/api-server/src/routes/auth.ts` (POST /api/auth/signup, /signin, /signout, GET /me)
- Session middleware: `artifacts/api-server/src/middlewares/sessionAuth.ts` (requireSession)
- Admin access: controlled by `ADMIN_EMAILS` env var (comma-separated emails)
- `req.session.userId` is the user's DB integer ID (no Clerk lookup needed)
- API key prefix: `dr_`

## Database Schema (PostgreSQL)

Tables: `users`, `connected_accounts`, `api_keys`, `tool_calls`, `subscriptions`

- `users`: email/password user with `plan` (free/plus/pro/max), `passwordHash`, nullable `clerkId`, and `toolCallsUsed` counter
- `connected_accounts`: OAuth tokens per platform per user; unique on `(userId, platform)`
- `api_keys`: SHA-256 hashed API keys for MCP authentication
- `tool_calls`: Audit log of every MCP tool invocation

## MCP Server

- Endpoint: `/mcp/sse` (SSE, GET) — authenticates via `Authorization: Bearer <api_key>` header
- Endpoint: `/mcp/message?sessionId=<id>` (POST) — receives MCP messages
- Creates a new `McpServer` per SSE session; auth context passed via closure to all tool handlers
- 22 tools across 4 platforms:
  - **Google Ads**: list_campaigns, pause/enable_campaign, update_budget, get_performance, list_keywords
  - **Meta Ads**: list_campaigns, get_insights, pause/enable_campaign, create_campaign, list_ad_sets
  - **LinkedIn Ads**: list_campaigns, get_analytics, pause_campaign, update_campaign
  - **TikTok Ads**: list_campaigns, get_reports, pause/enable_campaign, update_campaign, list_ad_groups

## OAuth Flows

Routes at `/api/oauth/{google,meta,linkedin,tiktok}/{connect,callback,disconnect}`. Protected by `requireSession`. User ID taken from `req.session.userId` directly (no DB lookup). Tokens stored in `connected_accounts` table with upsert on `(userId, platform)`.

## Frontend Pages

| Route | Page |
|---|---|
| `/` | Landing (MCP SaaS theme, white/blue) |
| `/sign-in` | Email/password sign-in |
| `/sign-up` | Email/password registration |
| `/dashboard` | Platform connection tiles, usage meter, API key management, MCP URL |
| `/setup` | Per-AI-client setup guides (Claude, Claude Code, ChatGPT, Cursor, Gemini CLI) |
| `/pricing` | Tool-call based pricing (free=15, plus=150, pro=600, max=3000/month) |
| `/settings` | User profile, plan, danger zone |
| `/docs` | Documentation with slug routing via SLUG_MAP |
| `/about` | About page |
| `/privacy` | Privacy policy |
| `/terms` | Terms of service |

## API Routes

- `POST /api/auth/signup` — register with email/password
- `POST /api/auth/signin` — login, sets session cookie
- `POST /api/auth/signout` — clear session
- `GET /api/auth/me` — current session user
- `GET /api/user/me` — user info, connected accounts, API keys, usage
- `POST /api/user/api-keys` — create API key (returns raw key once)
- `DELETE /api/user/api-keys/:id` — revoke API key
- `GET /api/user/usage` — tool call history
- `GET /api/admin/*` — admin routes (requires ADMIN_EMAILS match)

## Key Commands

```bash
pnpm run typecheck                              # typecheck all packages
pnpm --filter @workspace/api-server run dev    # run API server
pnpm --filter @workspace/adspirer run dev      # run frontend
pnpm --filter @workspace/db run push           # push DB schema
```

## Required Environment Variables

- `SESSION_SECRET` — secret for express-session cookie signing
- `ADMIN_EMAILS` — comma-separated admin emails (e.g. admin@example.com)
- `DATABASE_URL` — PostgreSQL connection string
- `PUBLIC_URL` — base URL for OAuth redirect URIs
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ADS_DEVELOPER_TOKEN`
- `META_APP_ID`, `META_APP_SECRET`
- `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`
- `TIKTOK_APP_ID`, `TIKTOK_APP_SECRET`

## Production Notes

- Designed for Hostinger Business/Cloud (Node.js + MySQL) — swap Drizzle adapter to MySQL2 at deploy time
- MCP SSE sessions are in-memory (Map); use Redis or sticky sessions for multi-instance deployments
- API keys are SHA-256 hashed; raw keys shown only once at creation time
- Session cookie named `dr.sid`, 30-day expiry, httpOnly, sameSite=lax
