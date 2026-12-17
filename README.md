# Agency Board Task Tracker

Agency Board Task Tracker is a multi-tenant Next.js SaaS app for managing agency work. Each sign-up creates its own workspace with real accounts powered by **Better Auth**, email invites, and **Neon Postgres** data managed through **Drizzle ORM** with strict server-side workspace isolation. Inside a workspace, teams get a kanban task board, Projects (timeline, requirements, features, and costed resources), and a Subscriptions tracker for every tool and app the agency pays for — all synced live via Server-Sent Events (SSE) on **Render**.

## Features

### Accounts & workspaces

- Email/password sign-up, log-in, and sign-out backed by Better Auth (`better-auth`) and HTTP-only session cookies.
- Password reset by email (Resend): `/forgot-password` sends a single-use link valid for one hour; `/reset-password` sets the new password and signs the account out on every device. Responses never reveal whether an email has an account.
- Each sign-up bootstraps a new workspace with a default set of board columns (Initiate, Briefing, In Production, Review, Done, Live) and makes the signer-upper the workspace owner.
- Owners invite teammates by email from the "Team" modal; invites generate a shareable single-use `/invite/[token]` link verified against the invited email address.
- Every table is scoped by `workspace_id`, and every Server Action and Route Handler verifies active workspace membership (or owner role for admin actions) before touching Postgres.
- Live sync: Server-Sent Events (`/api/workspace/events`) plus window-focus refresh keep changes made by teammates synced live across open tabs.

### Task board

- Kanban board with editable workflow columns. Column management (rename, reorder, add, delete, and "counts as complete" flagging) from the "Columns" button in the header. A column can't be deleted while it still has cards.
- Task cards with client, multiple assignees, priority, deadline, and overdue/due-soon status.
- Drag and drop cards between columns, or use the "Move to" selector in the task detail view. Moving a card forward automatically marks earlier stages complete.
- Per-task subtask checklist with add/toggle/assign/delete, separate from the stage pipeline.
- Private file attachments (up to 10 MB per file) stored in Neon Postgres (`attachment_blobs` `bytea` table) behind authenticated upload/download routes.
- Optionally assign a task to a Project from the task form or its detail view; assigned tasks show a project chip on their card.
- Search and filter bar (text search over name/client/description, plus assignee, priority, and project filters).
- Summary stats for total, overdue, due-soon, and completed tasks.
- Undo toast after deleting a task (6-second window, including attachment restoration).
- Export the board to a JSON file and re-import it later (with a confirmation step before it replaces the board).

### Projects

- A Project groups tasks under a name, client, status (planning/active/on hold/completed), start date, and target date.
- Each project has its own features checklist, requirements checklist, and a costed resource list (name, cost, notes) with a running total.
- "View Board" from a project filters the task board down to that project's tasks.
- Deleting a project asks for confirmation first; its tasks are kept and simply unassigned from the project (not deleted).

### Subscriptions

- Workspace-wide tracker for every tool, app, and service the agency pays for — distinct from a project's one-off resource costs.
- Each entry has a category, cost, billing cycle (monthly/yearly/weekly/one-time), status (active/trial/cancelled), renewal date, an owner (team member), a link, and notes.
- A summary row shows estimated monthly spend, estimated annual spend, active tool count, and how many renewals are due in the next 14 days.
- Deleting a subscription asks for confirmation first.

### Onboarding & polish

- One-time welcome modal on first visit, offering a guided product tour or the option to skip straight to the board.
- A replayable product tour (from the "Help" button) spotlighting the Board/Projects/Subscriptions tabs, the summary bar, task creation, search/filters, the board itself, and team/column management.
- An empty-board guide shown whenever the board has zero tasks, distinct from the per-column "No matches" message shown while a filter excludes everything.
- Hover/focus tooltips on icon-only buttons, including dynamic tooltips explaining why a delete action is disabled.
- Responsive styling for desktop and smaller screens.

## Tech Stack

- Next.js `16.5.3` (App Router + Server Actions + Route Handlers)
- React `19.2.6`
- TypeScript
- **Neon Postgres** (`pg`) + **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`)
- **Better Auth** (`better-auth` with `drizzleAdapter` & `nextCookies`)
- **Render** Web Service deployment (`render.yaml` + `/api/health`)
- CSS Modules are not used; global styling lives in `app/globals.css`
- `next/font` for Syne and DM Sans
- `lucide-react` for icons
- ESLint with `eslint-config-next`

## Requirements

- Node.js `>=20.9.0` (Node 22 recommended on Render)
- A **Neon** PostgreSQL database (free tier works great)

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Neon database, then copy `.env.example` to `.env.local` and fill in your values:

   ```bash
   cp .env.example .env.local
   ```

   ```text
   DATABASE_URL=postgresql://...
   DATABASE_URL_UNPOOLED=postgresql://...
   BETTER_AUTH_SECRET=<openssl rand -base64 32>
   BETTER_AUTH_URL=http://localhost:3000
   RESEND_API_KEY=            # optional locally: reset emails print to the console
   EMAIL_FROM=
   ```

   Without `DATABASE_URL`, the app renders the marketing landing page instead of crashing.

3. Apply the Drizzle SQL migration to your Neon database:

   ```bash
   npm run db:migrate
   ```

   *(Alternatively, run `drizzle/0000_init.sql` directly in the Neon SQL Editor, or run `npm run db:push` during development.)*

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`, sign up, and you'll land on a fresh empty workspace.

## Scripts

```bash
npm run dev          # local development server
npm run build        # production build + TypeScript check
npm run start        # production server bound to 0.0.0.0 (Render-ready)
npm run lint         # ESLint
npm run db:generate  # generate Drizzle migrations from lib/db/schema.ts
npm run db:migrate   # apply migrations in drizzle/ to Neon Postgres
npm run db:push      # push schema directly to Neon Postgres
npm run db:studio    # open Drizzle Studio
```

## Project Structure

```text
.
├── app/
│   ├── actions/workspace.ts              # Authenticated Server Actions for all workspace CRUD
│   ├── api/
│   │   ├── auth/[...all]/route.ts        # Better Auth catch-all handler
│   │   ├── health/route.ts               # Render health check (does not wake Neon)
│   │   └── workspace/
│   │       ├── attachments/route.ts      # Authenticated multipart file upload (bytea)
│   │       ├── attachments/[id]/route.ts # Authenticated attachment download
│   │       └── events/route.ts           # Authenticated SSE live-sync stream
│   ├── features/page.tsx                 # Public product features overview
│   ├── forgot-password/                  # Request a password reset email
│   ├── invite/[token]/                   # Public invite-accept page + client panel
│   ├── login/                            # Server-checked login page + Better Auth form
│   ├── reset-password/                   # Choose a new password from an emailed link
│   ├── pricing/page.tsx                  # Public early-access pricing & FAQ page
│   ├── signup/                           # Server-checked signup page + workspace bootstrap form
│   ├── error.tsx                         # Client route error boundary
│   ├── icon.tsx                          # Dynamic app icon
│   ├── not-found.tsx                     # Custom 404 page
│   ├── robots.ts                         # Crawler rules
│   ├── globals.css                       # Studio design tokens and global UI styles
│   ├── layout.tsx                        # Root layout, metadata, viewport, and font setup
│   └── page.tsx                          # Server Component: resolves workspace or marketing home
├── components/
│   ├── Board.tsx                         # Client orchestrator: state, optimistic updates & SSE sync
│   └── ...                               # Presentational board, project, subscription & modal UI
├── drizzle/
│   └── 0000_init.sql                     # Initial Postgres schema (Better Auth + app tables)
├── lib/
│   ├── auth.ts                           # Server Better Auth instance + session helper
│   ├── auth-client.ts                    # Browser Better Auth React client
│   ├── email.ts                          # Resend transport + password reset email template
│   ├── db/
│   │   ├── index.ts                      # Pooled pg + Drizzle client
│   │   └── schema.ts                     # Full Drizzle schema (auth + multi-tenant domain)
│   ├── realtime.ts                       # In-process workspace SSE pub/sub bus
│   ├── security.ts                       # Redirect, URL, filename, and CSV sanitizers
│   ├── tasks.ts                          # Storage-agnostic domain types & pure utilities
│   ├── workspace-server.ts               # Server-only Drizzle queries & tenant access guards
│   ├── workspace-types.ts                # Shared client/server workspace types
│   └── workspace.ts                      # Client facade over Server Actions & attachment APIs
├── drizzle.config.ts
├── next.config.mjs
├── proxy.ts                              # Next.js 16 request proxy (cookie gate)
├── render.yaml                           # Render Blueprint for Node Web Service deployment
├── eslint.config.mjs
├── package.json
└── tsconfig.json
```

## Deploying to Render

1. Push this repository to GitHub/GitLab and either import `render.yaml` as a **Render Blueprint** or create a **Web Service** manually:
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run start`
   - **Health Check Path:** `/api/health`
2. Set the environment variables in the Render dashboard:
   - `DATABASE_URL` — your Neon pooled connection string (`-pooler...neon.tech/neondb?sslmode=require`)
   - `DATABASE_URL_UNPOOLED` — *(optional)* your Neon direct connection string for migrations
   - `BETTER_AUTH_SECRET` — auto-generated by `render.yaml`, or generate with `openssl rand -base64 32`
   - `BETTER_AUTH_URL` — your public Render URL or custom domain (if omitted, falls back to Render's `RENDER_EXTERNAL_URL`)
   - `RESEND_API_KEY` — API key from [Resend](https://resend.com/api-keys); required for password reset emails
   - `EMAIL_FROM` — sender on a domain verified in Resend, e.g. `Agency Board <no-reply@yourdomain.com>`
3. Apply the schema once to Neon (`npm run db:migrate` locally with `DATABASE_URL` set, or enable `preDeployCommand: npm run db:migrate` on paid Render plans).

> **Note on SSE & scaling:** `/api/workspace/events` uses an in-process pub/sub bus that works out of the box with zero extra services on a single Render Web Service instance, paired with window-focus/visibility refresh. If you scale horizontally to multiple Render instances later, swap `lib/realtime.ts` to Postgres `LISTEN`/`NOTIFY` or Redis pub/sub.
