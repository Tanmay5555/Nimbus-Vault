# NimbusVault

> **Private Cloud Storage & File Sharing Vault built with Next.js 16, React 19, Tailwind CSS v4, and Supabase**

Live Deployment: [nimbus-vault-blue.vercel.app](https://nimbus-vault-blue.vercel.app/)

---

## Features

- **Calm, Minimalist Workspace UI:** Light-first editorial cloud interface (`#F7F8FA` / `#FFFFFF` with `#2563EB` blue accents and full dark mode support), featuring a **Dashboard Overview** with category folder cards (`Images`, `Documents`, `Videos`), live **Storage Overview** breakdown bar, and recent files table/grid views.
- **Private User-Scoped Cloud Storage:** Upload files and nested folders via file picker, `+ Create new` menu, or drag-and-drop, backed by a private Supabase Storage bucket (`files`) with Row-Level Security (`auth.uid()` path isolation).
- **In-Browser File Inspector & Live Previews:** Slide-over inspector fetching short-lived signed URLs for images, PDFs, audio, video, and small text/code files, plus inline file renaming, starring, and color tagging.
- **Postgres-Synced Metadata, Trash & Restore:** Stars, category tags (`Important`, `Work`, `Personal`, `Draft`), original-path Trash/Restore, recursive folder deletion, and Empty Trash purge backed by `public.vault_items`.
- **Protected Share Links:** Generate cryptographically random share tokens with optional `bcryptjs` password protection, custom expiration dates, view counters, and server-signed download URLs.
- **Plan & Billing Overview:** Dedicated in-workspace **Plan & billing** view and landing page comparison (`Free`, `Plus`, `Family`) with Monthly / Yearly toggle and live storage capacity tracking.
- **Storage Quota & Rate Limiting:** Server-side 50 MB per-file / 10 GB per-user quota checks (`/api/files/upload-check`), blocked executable extension validation, and Postgres-backed rate limiting (`check_rate_limit` RPC) on AI and share endpoints.
- **Next.js 16 Route Protection:** Session refresh and optimistic route guarding via `src/proxy.js`, paired with server-side `supabase.auth.getUser()` verification.
- **Command Palette & AI Assistant:** `Ctrl+K` / `Cmd+K` quick navigation palette and streaming **Nimbus Assistant** chat widget powered by the Vercel AI SDK (`@ai-sdk/openai`) behind authenticated `/api/chat`.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router + `src/proxy.js`)
- **UI:** React 19, Tailwind CSS v4, Radix UI Primitives, Lucide Icons, `next-themes`
- **Auth, DB & Storage:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL + RLS + Storage)
- **AI Integration:** Vercel AI SDK (`ai`, `@ai-sdk/openai`)
- **Security & Testing:** `bcryptjs`, Node `crypto`, Vitest, ESLint, GitHub Actions CI

---

## Routes & API Endpoints

### Pages
| Route | Description | Access |
| :--- | :--- | :--- |
| `/` | Marketing landing page when signed out; Dashboard (`overview`, `files`, `starred`, `recent`, `trash`, `plans`) when signed in | Public / Auth-adaptive |
| `/login` | Split-screen email/password sign-in & password reset | Public (redirects to `/` if signed in) |
| `/signup` | Split-screen account registration | Public (redirects to `/` if signed in) |
| `/profile` | Profile details, private avatar upload, and password reset | Protected (`proxy.js` → `/login?next=/profile`) |
| `/share/[token]` | Public shared-file download page (supports password gate) | Public |
| `/auth/auth-code-error` | Error page for invalid/expired auth verification links | Public |

### API & Auth Callback Routes
| Route | Method | Description |
| :--- | :--- | :--- |
| `/auth/callback` | `GET` | Exchanges Supabase auth `code` for a session and redirects safely |
| `/api/chat` | `POST` | Authenticated, rate-limited streaming AI assistant endpoint |
| `/api/files/upload-check` | `POST` | Validates filename/size and checks the 10 GB user storage quota |
| `/api/share/create` | `POST` | Creates a password/expiring share link scoped to the owner's file |
| `/api/share/[token]` | `GET` | Returns public share metadata (filename, password flag, expiration) |
| `/api/share/access` | `POST` | Verifies share token/password and returns a signed download URL |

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

> **Note:** `SUPABASE_SERVICE_ROLE_KEY` is required for public share link routes (`/api/share/[token]` and `/api/share/access`). Set the same variables in your **Vercel Project Settings** before deploying.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
Nimbus-Vault/
├── .github/workflows/ci.yml          # GitHub Actions (lint, test, build)
├── supabase/schema.sql               # Postgres tables, RPCs, RLS & storage policies
├── src/
│   ├── proxy.js                      # Next.js 16 session refresh & route guard
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/                 # Authenticated, rate-limited AI stream endpoint
│   │   │   ├── files/upload-check/   # Quota & upload validation gate
│   │   │   └── share/                # Share creation, token metadata & unlock endpoints
│   │   ├── auth/                     # Callback & auth-code-error routes
│   │   ├── login/                    # Email/password sign-in
│   │   ├── signup/                   # Registration
│   │   ├── profile/                  # Profile settings, private avatar & password reset
│   │   ├── share/[token]/            # Public share download page
│   │   ├── globals.css               # Tailwind v4 theme tokens & animations
│   │   ├── icon.svg                  # App favicon
│   │   ├── layout.jsx                # Root layout & global providers
│   │   └── page.jsx                  # Landing / Dashboard orchestrator
│   ├── components/
│   │   ├── dashboard/                # Sidebar, header, stat cards, grid/list views, plans, batch bar
│   │   ├── providers/                # Theme & context providers
│   │   ├── ui/                       # Reusable Radix/Tailwind primitives
│   │   ├── auth-layout.jsx           # Split-screen auth shell
│   │   ├── brand-mark.jsx            # Brand logo & folder SVG illustrations
│   │   ├── chat-widget.jsx           # Floating Nimbus Assistant widget
│   │   ├── command-palette.jsx       # Ctrl+K / Cmd+K quick command modal
│   │   ├── file-inspector.jsx        # Slide-over preview, metadata, share & AI drawer
│   │   ├── home-landing.jsx          # Marketing landing page
│   │   ├── share-dialog.jsx          # Share link generator modal
│   │   └── storage-analytics.jsx     # Storage breakdown & cleanup modal
│   ├── hooks/use-vault-files.js      # Storage, metadata & batch operations hook
│   └── utils/
│       ├── cn.js                     # Classname merge helper
│       ├── format.js                 # File size, category & tag helpers
│       ├── rate-limit.js             # Postgres RPC rate limiter (+ local fallback)
│       ├── validation.js             # Path traversal, filename & upload validation
│       └── supabase/                 # Browser, SSR server & admin clients
├── tests/                            # Vitest unit & API route tests
├── next.config.mjs                   # Security response headers
└── vitest.config.mjs                 # Vitest configuration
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
