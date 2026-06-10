# Reforge

Turn any YouTube video into five ready-to-post LinkedIn articles in minutes.

Paste a YouTube URL → Reforge fetches the transcript, extracts a title, and uses an AI model to write five distinct post formats (educational, story, contrarian, listicle, personal). Posts are scored for predicted engagement and can be edited before you copy or export them.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Auth & Database | Supabase (PostgreSQL + RLS) |
| AI | Groq — Llama 3.3 70B |
| Job Queue | BullMQ + Redis |
| Styling | Tailwind CSS + Radix UI |
| Language | TypeScript |

---

## Prerequisites

- Node.js 18+
- A running Redis instance (local or remote)
- [Supabase](https://supabase.com) project
- [Groq](https://console.groq.com) API key (free tier available)

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
# Supabase — https://supabase.com/dashboard/project/<id>/settings/api
NEXT_PUBLIC_SUPABASE_URL=https://<id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# Groq — https://console.groq.com/keys
GROQ_API_KEY=...

# Redis
REDIS_URL=redis://localhost:6379
```

### 3. Set up the database

In your Supabase project, open the **SQL Editor** and run the full contents of:

```
supabase/schema.sql
```

This creates the `projects`, `jobs`, and `generated_posts` tables with Row Level Security policies and triggers.

### 4. Enable Supabase Auth

In your Supabase dashboard go to **Authentication → Providers** and enable the OAuth provider you want (e.g. Google). Set the redirect URL to:

```
http://localhost:3000/api/auth/callback
```

---

## Running

### Development (Next.js only)

```bash
npm run dev
```

> The app will start but no jobs will be processed until the worker is also running.

### Development (app + worker together)

```bash
npm run dev:all
```

Starts the Next.js dev server and the BullMQ content worker concurrently.

### Worker only

```bash
npm run worker        # watch mode (restarts on file change)
npm run worker:start  # run once
```

### Production

```bash
npm run build
npm start
```

Run the worker as a separate process alongside the Next.js server.

---

## How It Works

```
User submits YouTube URL
        │
        ▼
POST /api/projects
  ├── Creates a project row (status: pending)
  ├── Creates a job row (progress: 0)
  └── Enqueues a BullMQ job
        │
        ▼
Content Worker (processProject)
  ├── 10%  Fetch YouTube transcript
  ├── 30%  Clean transcript (strip annotations, normalize whitespace)
  ├── 45%  Extract video title via AI
  ├── 60%  Generate 5 LinkedIn posts via AI
  ├── 85%  Save posts to database
  └── 100% Mark job + project as completed
        │
        ▼
Frontend polls job progress → displays posts when ready
User edits posts → PATCH /api/posts/:id
```

If any step fails the job and project are marked `failed` and the error message is stored.

---

## API Routes

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/projects` | List the authenticated user's projects |
| `POST` | `/api/projects` | Create a project and enqueue a job |
| `GET` | `/api/projects/:id` | Fetch a single project with jobs and posts |
| `DELETE` | `/api/projects/:id` | Delete a project (cascades to jobs and posts) |
| `PATCH` | `/api/posts/:id` | Edit a generated post |
| `GET` | `/api/auth/callback` | Supabase OAuth callback |

---

## Project Structure

```
src/
├── app/
│   ├── api/                  # API route handlers
│   │   ├── auth/callback/
│   │   ├── posts/[id]/
│   │   └── projects/[id]/
│   ├── auth/                 # Login page
│   ├── dashboard/            # Project list
│   └── projects/[id]/        # Project detail + posts
├── components/
│   ├── dashboard/            # CreateProjectForm, ProjectCard, VirtualProjectList
│   ├── layout/               # Navbar, Footer, AnimatedBackground
│   ├── projects/             # PostCard, ProgressTracker, ExportAllButton
│   └── ui/                   # Radix-based primitives (button, input, badge …)
├── lib/
│   ├── ai.ts                 # Groq API calls — post generation + title extraction
│   ├── processor.ts          # Full pipeline orchestration (used by the worker)
│   ├── queue.ts              # BullMQ queue setup + addContentJob helper
│   ├── transcript.ts         # YouTube transcript fetch + cleaning
│   └── utils.ts              # cn, formatDate, formatRelativeTime
├── server/workers/
│   └── contentWorker.ts      # BullMQ worker entry point
├── types/
│   └── index.ts              # Shared TypeScript types
└── middleware.ts              # Route protection (redirects unauthenticated users)

supabase/
└── schema.sql                # Database schema + RLS policies
```

---

## Database Schema

### `projects`
Stores each user's YouTube URL, the extracted title, and a processing status (`pending` → `processing` → `completed` / `failed`).

### `jobs`
Tracks queue job progress (0–100%) and the current processing step. One job per project.

### `generated_posts`
Stores the five AI-generated LinkedIn posts per project. Each post has a `type`, `hook`, `content`, `cta`, `score` (1–100), and an `is_edited` flag that is set to `true` on the first user edit.

All tables have Row Level Security enabled — users can only access their own data. The worker uses the Supabase service role key to write across all rows.

---

## Testing

```bash
npm test                # run once
npm run test:watch      # watch mode
npm run test:coverage   # with coverage report
```

The test suite covers:

- **`lib/utils`** — pure helper functions
- **`lib/transcript`** — video ID extraction, transcript cleaning, YouTube API integration
- **`lib/ai`** — Groq API integration, JSON sanitization, score clamping, post normalization
- **`lib/queue`** — Redis URL parsing, BullMQ configuration
- **`lib/processor`** — full pipeline (happy path, progress tracking, error handling)
- **`api/projects`** — auth, validation, DB error paths
- **`api/projects/[id]`** — ownership checks, 404 handling
- **`api/posts/[id]`** — field validation, 403 ownership, `is_edited` flag

All external services (Supabase, Groq, Redis, YouTube) are mocked — no real network calls are made during tests.
