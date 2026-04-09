# Digital Rubix — Ads Campaigns (MCP Server SaaS for Advertising)

## Overview

Digital Rubix Ads Campaigns is a hosted MCP (Model Context Protocol) server that lets users connect their ad accounts (Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads) and manage them through AI assistants like Claude, ChatGPT, Cursor, and Gemini via natural language.

## Architecture

pnpm monorepo with TypeScript throughout.

| Package | Path | Purpose |
|---|---|---|
| `@workspace/adspirer` | `artifacts/adspirer/` | React + Vite frontend |
| `@workspace/api-server` | `artifacts/api-server/` | Express 5 API + MCP server (SSE transport) |
| `@workspace/db` | `lib/db/` | Drizzle ORM schema + PostgreSQL client |

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24 / **TypeScript**: 5.9
- **Frontend**: React + Vite + Tailwind + shadcn/ui + Wouter routing + TanStack Query
- **Auth**: Custom email/password auth with bcryptjs + express-session (cookie: `dr.sid`, 30-day expiry)
- **API**: Express 5
- **MCP**: `@modelcontextprotocol/sdk` with SSE transport
- **Database**: PostgreSQL + Drizzle ORM
- **Payments**: Stripe (subscriptions, checkout, billing portal, webhook)
- **Build**: esbuild (backend)

## Authentication

- **No Clerk** — fully custom email/password auth
- Frontend context: `artifacts/adspirer/src/context/auth.tsx`
- Backend routes: `artifacts/api-server/src/routes/auth.ts`
- Session middleware: `artifacts/api-server/src/middlewares/sessionAuth.ts` (requireSession)
- Admin access: controlled by `ADMIN_EMAILS` env var
- `req.session.userId` is the user's DB varchar(36) UUID
- API key prefix: `dr_`

## Database Schema (PostgreSQL)

Tables: `users`, `connected_accounts`, `api_keys`, `tool_calls`, `subscriptions`

- `users`: email/password user with `plan` (free/plus/pro/max), `passwordHash`, nullable `clerkId`, `toolCallsUsed` counter
- `connected_accounts`: OAuth tokens per platform per user; unique on `(userId, platform)`
- `api_keys`: SHA-256 hashed API keys for MCP authentication
- `tool_calls`: Audit log of every MCP tool invocation
- `subscriptions`: Stripe subscription tracking (`stripeCustomerId`, `stripeSubscriptionId`, `plan`, `status`, `currentPeriodStart/End`)

## MCP Server

- Endpoint: `/mcp/sse` (SSE, GET) — authenticates via `Authorization: Bearer <api_key>` header
- Endpoint: `/mcp/message?sessionId=<id>` (POST) — receives MCP messages
- MCP server name: `digital-rubix-mcp`, version 2.0.0
- Creates a new `McpServer` per SSE session; auth context passed via closure
- **58 tools** across 4 platforms:

### Google Ads (18 tools)
list_campaigns, pause_campaign, enable_campaign, update_budget, get_performance, list_keywords, add_keyword, pause_keyword, create_campaign, create_ad_group, create_text_ad, list_ad_groups, get_search_terms, list_audiences, create_remarketing_list, schedule_campaign, list_accessible_customers, get_account_info

### Meta Ads (15 tools)
list_campaigns, get_insights, pause_campaign, enable_campaign, create_campaign, list_ad_sets, create_ad_set, list_ads, create_ad, get_ad_preview, list_custom_audiences, create_custom_audience, get_reach_estimate, list_pixels, duplicate_campaign

### LinkedIn Ads (13 tools)
list_campaigns, get_analytics, pause_campaign, update_campaign, create_campaign, list_ad_creatives, create_ad_creative, list_audiences, create_audience, upload_image_asset, list_campaign_groups, create_campaign_group, get_account_info

### TikTok Ads (12 tools)
list_campaigns, get_reports, pause_campaign, enable_campaign, update_campaign, list_ad_groups, create_campaign, create_ad_group, create_ad, list_ads, get_audience_insights, get_account_info

## Error Handling (S10)

All MCP tool files use:
- `withRetry` wrapper on all API call functions (3 attempts, 1s initial delay, exponential backoff)
- `formatApiError(platform, e)` in all catch blocks — produces platform-specific, human-readable error messages for 401/403/429/404/400/503 scenarios
- Retry utility: `artifacts/api-server/src/utils/retry.ts`

## OAuth Flows

Routes at `/api/oauth/{google,meta,linkedin,tiktok}/{connect,callback,disconnect}`. Protected by `requireSession`. Tokens stored in `connected_accounts` table with upsert on `(userId, platform)`.

OAuth callback URLs:
- Google: `{PUBLIC_URL}/api/oauth/google/callback`
- Meta: `{PUBLIC_URL}/api/oauth/meta/callback`
- LinkedIn: `{PUBLIC_URL}/api/oauth/linkedin/callback`
- TikTok: `{PUBLIC_URL}/api/oauth/tiktok/callback`

## Payments (Stripe)

Routes at `artifacts/api-server/src/routes/payments.ts`:
- `POST /api/payments/checkout` — create Stripe Checkout session (requires session auth)
- `GET /api/payments/portal` — redirect to Stripe Billing Portal (requires session auth)
- `POST /api/payments/webhook` — Stripe webhook (raw body, signature verified)

Webhook URL to register in Stripe Dashboard: `{PUBLIC_URL}/api/payments/webhook`

Webhook events handled: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`

Plan sync: `syncPlanToUser()` keeps `users.plan` in sync when subscriptions change.

Price IDs configured per plan via env vars: `STRIPE_PLUS_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `STRIPE_MAX_PRICE_ID`

## Pricing

| Plan | Tool Calls/month | Price |
|------|-----------------|-------|
| Free | 15 | $0 |
| Plus | 150 | $49 |
| Pro | 600 | $99 |
| Max | 3,000 | $199 |

## Frontend Pages

| Route | Page |
|---|---|
| `/` | Landing (MCP SaaS theme, white/blue) |
| `/sign-in` | Email/password sign-in |
| `/sign-up` | Email/password registration |
| `/dashboard` | Platform tiles, usage meter, API key management, MCP URL |
| `/setup` | Per-AI-client setup guides (Claude, Claude Code, ChatGPT, Cursor, Gemini CLI) |
| `/pricing` | Tool-call based pricing with Stripe checkout |
| `/billing` | Current plan, upgrade, Stripe portal |
| `/settings` | User profile, plan, danger zone |
| `/docs` | Documentation with slug routing |
| `/about` | About page |
| `/privacy` | Privacy policy |
| `/terms` | Terms of service |
| `/admin` | Admin panel (11 tabs: Overview, Users, Tool Calls, Campaigns, Assets, Token Expiry, API Health, Integrations, Settings, Analytics, Logs) |

## API Routes

- `POST /api/auth/signup` — register with email/password
- `POST /api/auth/signin` — login, sets session cookie
- `POST /api/auth/signout` — clear session
- `GET /api/auth/me` — current session user
- `GET /api/user/me` — user info, connected accounts, API keys, usage
- `POST /api/user/api-keys` — create API key
- `DELETE /api/user/api-keys/:id` — revoke API key
- `GET /api/user/usage` — tool call history
- `POST /api/payments/checkout` — Stripe checkout session
- `GET /api/payments/portal` — Stripe billing portal redirect
- `POST /api/payments/webhook` — Stripe webhook (raw body)
- `GET /api/admin/*` — admin routes (requires ADMIN_EMAILS match)
  - `GET /api/admin/users` — all users
  - `GET /api/admin/tool-calls` — all tool calls with pagination
  - `GET /api/admin/campaigns` — campaigns across platforms
  - `GET /api/admin/assets` — asset library
  - `GET /api/admin/api-health` — platform API health checks
  - `GET /api/admin/token-expiry` — OAuth token expiry status
  - `GET/POST/DELETE /api/admin/credentials` — credential management
  - `GET/POST /api/admin/settings` — platform settings

## Key Commands

```bash
pnpm run typecheck                              # typecheck all packages
pnpm --filter @workspace/api-server run dev    # run API server
pnpm --filter @workspace/adspirer run dev      # run frontend
psql "$DATABASE_URL" < schema.sql              # push DB schema directly
```

## Required Environment Variables

- `SESSION_SECRET` — secret for express-session cookie signing
- `ADMIN_EMAILS` — comma-separated admin emails
- `DATABASE_URL` — PostgreSQL connection string
- `PUBLIC_URL` — base URL for OAuth redirect URIs and Stripe webhook
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ADS_DEVELOPER_TOKEN`
- `META_APP_ID`, `META_APP_SECRET`
- `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`
- `TIKTOK_APP_ID`, `TIKTOK_APP_SECRET`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PLUS_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `STRIPE_MAX_PRICE_ID`

Note: Ad platform credentials (except Google developer token) are stored per-user in `connected_accounts` via OAuth. Admin-level credentials (Stripe keys, Google developer token) are stored in the `platform_settings` table with `cred.` prefix and loaded into `process.env` at startup via `loadCredentials.ts`.

## Production Notes

- MCP SSE sessions are in-memory (Map); use sticky sessions for multi-instance deployments
- API keys are SHA-256 hashed; raw keys shown only once at creation time
- Session cookie named `dr.sid`, 30-day expiry, httpOnly, sameSite=lax
- Stripe webhook requires raw body — handled in `app.ts` before JSON body-parser
- All MCP API calls use retry with exponential backoff (max 3 attempts)
