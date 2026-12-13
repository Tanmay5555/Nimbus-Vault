# Nimbus-Vault

> **Private Cloud Storage & File Sharing Vault built with Next.js 16, React 19, Tailwind CSS v4, and Supabase**

Live Deployment: [nimbus-vault-blue.vercel.app](https://nimbus-vault-blue.vercel.app/)

---

## Features

- **Private User-Scoped Cloud Storage:** Upload files and nested folders via file picker or drag-and-drop, backed by private Supabase Storage (`files` bucket) with Row-Level Security (`auth.uid()` folder isolation).
- **In-Browser File Inspector & Live Previews:** Side-drawer inspector fetching short-lived signed URLs for images, PDFs, audio, video, and small text/code files, plus inline file renaming.
- **Postgres-Synced Metadata, Trash & Restore:** Stars, category tags (`Important`, `Work`, `Personal`, `Draft`), original-path Trash/Restore, recursive folder deletion, and Empty Trash purge backed by `vault_items` in Postgres.
- **Protected Share Links:** Generate cryptographically random share tokens with optional `bcryptjs` password protection, expiration dates, view counters, and server-signed download URLs.
- **Storage Quota & Rate Limiting:** Server-side 50 MB per-file / 10 GB per-user quota checks (`/api/files/upload-check`), blocked executable extension validation, and Postgres-backed rate limiting (`check_rate_limit` RPC) on AI and share endpoints.
- **Next.js 16 Route Protection:** Session refresh and optimistic route guarding via `src/proxy.js`, paired with server-side `supabase.auth.getUser()` verification.
- **Command Palette & Time-Adaptive UI:** `Ctrl+K` / `Cmd+K` quick navigation, light/dark themes (`next-themes`), and 4 clock-based UI palettes (`Morning Dawn`, `Sunlit Day`, `Golden Sunset`, `Midnight Cosmic`).
- **Authenticated AI Assistant:** Streaming chat widget powered by the Vercel AI SDK (`@ai-sdk/openai`) behind authenticated, rate-limited `/api/chat`.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router + `src/proxy.js`)
- **UI:** React 19, Tailwind CSS v4, Radix UI Primitives, Lucide Icons
- **Auth, DB & Storage:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL + RLS + Storage)
- **AI Integration:** Vercel AI SDK (`ai`, `@ai-sdk/openai`)
- **Security & Testing:** `bcryptjs`, Node `crypto`, Vitest, GitHub Actions CI

---

## Getting Started

### Prerequisites

- **Node.js:** v22 LTS (or v20+)
- A **Supabase** project
- An **OpenAI API key** (optional, required only for `/api/chat`)

### 1. Clone & Install

```bash
git clone https://github.com/Tanmay5555/Nimbus-Vault.git
cd Nimbus-Vault
npm install
```

### 2. Provision Supabase Schema & Storage Policies

Open the **Supabase SQL Editor** in your project dashboard and run [supabase/schema.sql](supabase/schema.sql). This creates:
- The private `files` storage bucket (50 MB object limit) with user-scoped `storage.objects` RLS policies
- `public.file_shares` with owner-only RLS and `increment_share_views` RPC
- `public.vault_items` with owner-only RLS for stars, tags, trash restore paths, and storage quota accounting
- `public.rate_limits` and atomic `check_rate_limit` RPC

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`):

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

Set the same variables in your **Vercel Project Settings** before deploying.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
Nimbus-Vault/
├── .github/workflows/ci.yml      # GitHub Actions (lint, test, build)
├── supabase/schema.sql           # Postgres tables, RPCs, RLS & storage policies
├── src/
│   ├── proxy.js                  # Next.js 16 session refresh & route guard
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/             # Authenticated, rate-limited AI stream endpoint
│   │   │   ├── files/upload-check/ # Quota & upload validation gate
│   │   │   └── share/            # Share creation, token metadata & unlock endpoints
│   │   ├── auth/                 # Callback & auth-code-error routes
│   │   ├── login/                # Email/password sign-in
│   │   ├── signup/               # Registration
│   │   ├── profile/              # Profile settings, private avatar & password reset
│   │   ├── share/[token]/        # Public share download page
│   │   └── page.jsx              # Modular dashboard orchestrator
│   ├── components/
│   │   ├── dashboard/            # Sidebar, header, stat cards, grid/list views, batch bar
│   │   ├── providers/            # Theme & time-gradient context providers
│   │   └── ui/                   # Reusable Radix/Tailwind primitives
│   ├── hooks/use-vault-files.js  # Storage, metadata & batch operations hook
│   └── utils/
│       ├── format.js             # File size, category & tag helpers
│       ├── rate-limit.js         # Postgres RPC rate limiter (+ local fallback)
│       ├── validation.js         # Path traversal, filename & upload validation
│       └── supabase/             # Browser, SSR server & admin clients
├── tests/                        # Vitest unit & API route tests
├── next.config.mjs               # Security response headers
└── vitest.config.mjs             # Vitest configuration
```

---

## Available Scripts

- `npm run dev` — Start local development server
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit and API route tests
- `npm run build` — Create production build
- `npm run start` — Start production server

---

## License

Distributed under the MIT License.
