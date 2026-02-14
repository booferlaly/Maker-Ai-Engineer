# Maker - AI Workforce Management Platform

## Overview

Maker is a full-stack web application for managing, auditing, and optimizing AI agent workforces. It provides a dark, technical "engineer" aesthetic interface where users can:

- **Dashboard**: View an overview of goals, audit logs, AI-powered recommendations, and platform configuration status
- **Workforce Builder**: Describe business goals and get AI-powered analysis with recommended agent configurations
- **Agent Auditor**: Diagnose, fix, and optimize AI agents by running audits against them; Quick Fix generates AI-powered fixes for specific issues
- **Agents Page**: Browse, filter, and trigger AI agents from connected platforms (Relevance AI, MindPal)
- **Knowledge Base**: Store business context (brand, audience, goals, etc.) that Maker uses to personalize all AI features
- **Settings**: Configure API keys for external AI agent platforms

The app follows a single-user MVP/demo model — there's no multi-user authentication system; it assumes one user per deployment.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Overall Structure

The project uses a monorepo layout with three main directories:

- **`client/`** — React frontend (SPA)
- **`server/`** — Express backend (API server)
- **`shared/`** — Shared types, schemas, and route definitions used by both client and server

### Frontend Architecture

- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state; no global client state library
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming; dark mode by default
- **Animations**: Framer Motion for page transitions and component reveals
- **Forms**: react-hook-form with zod validation via @hookform/resolvers
- **Icons**: Lucide React
- **Build Tool**: Vite with React plugin

Path aliases configured in both TypeScript and Vite:
- `@/*` → `./client/src/*`
- `@shared/*` → `./shared/*`
- `@assets` → `./attached_assets/`

### Backend Architecture

- **Framework**: Express 5 on Node.js
- **Runtime**: tsx for development, esbuild bundles for production
- **API Pattern**: RESTful JSON APIs under `/api/*` prefix
- **Route Definition**: Centralized route contracts in `shared/routes.ts` with zod schemas for input validation
- **Storage Layer**: `IStorage` interface in `server/storage.ts` with `DatabaseStorage` implementation — abstracts all DB operations
- **Development**: Vite dev server runs as middleware inside Express for HMR
- **Production**: Static files served from `dist/public/`, with SPA fallback to `index.html`

### Database

- **Database**: PostgreSQL (required, connection via `DATABASE_URL` env var)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema-to-validation integration
- **Schema Location**: `shared/schema.ts` (main tables) and `shared/models/chat.ts` (chat tables)
- **Migrations**: Drizzle Kit with `db:push` command for schema sync
- **Connection**: `pg` Pool in `server/db.ts`

#### Tables:
1. **`users`** — Single-user settings: Relevance AI credentials, MindPal API key
2. **`goals`** — Business goals with AI analysis results and recommended agents (JSONB)
3. **`audit_logs`** — Agent audit results with issues (JSONB) and recommendations
4. **`knowledge_entries`** — Persistent business context (title, content, category) injected into all AI prompts
5. **`conversations`** — Chat conversation threads (from Replit integration)
5. **`messages`** — Individual chat messages linked to conversations

### Replit AI Integrations

Located in `server/replit_integrations/` and `client/replit_integrations/`, these are pre-built modules:

- **Chat** (`chat/`): Conversation CRUD and OpenAI-powered chat with streaming
- **Audio** (`audio/`): Voice recording, playback, speech-to-text, and text-to-speech via OpenAI
- **Image** (`image/`): Image generation and editing via OpenAI's gpt-image-1 model
- **Batch** (`batch/`): Rate-limited batch processing with retries for LLM API calls

These use environment variables `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` for the OpenAI client.

### Build Process

- **Development**: `npm run dev` runs tsx with Vite middleware for HMR
- **Production Build**: `npm run build` runs `script/build.ts` which:
  1. Builds client with Vite → `dist/public/`
  2. Bundles server with esbuild → `dist/index.cjs`
  3. Selectively bundles server dependencies from an allowlist to reduce cold start times
- **Production Start**: `npm start` runs the bundled `dist/index.cjs`

## External Dependencies

### Required Services
- **PostgreSQL**: Primary database, must be provisioned with `DATABASE_URL` environment variable
- **OpenAI API** (via Replit AI Integrations): Powers chat, voice, image generation, and goal analysis features. Uses `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`

### External AI Platforms (User-Configured)
- **Relevance AI**: Agent platform integration; users provide project ID, region, and API key via Settings page
- **MindPal**: Agent platform integration; users provide API key via Settings page

### Key NPM Packages
- `express` v5 — HTTP server
- `drizzle-orm` + `drizzle-kit` — Database ORM and migration tooling
- `openai` — OpenAI API client
- `zod` — Schema validation (shared between client and server)
- `@tanstack/react-query` — Client-side data fetching and caching
- `framer-motion` — Animations
- `wouter` — Client-side routing
- `react-hook-form` — Form management
- `shadcn/ui` components (Radix UI + Tailwind)
- `connect-pg-simple` — PostgreSQL session store (available but no auth system currently active)