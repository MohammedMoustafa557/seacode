# Sea Code Academy — Architectural Overview

This document provides a concise architectural summary for integrating a **Real-Time Live Coding Tournament** feature. Use it to align the new feature with existing tech stack, auth, data flow, and real-time patterns.

---

## 1. Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | **Next.js 16** (App Router), **React 19** |
| **Backend** | Next.js API Routes (REST), Server Actions; no separate backend server |
| **Database** | **Supabase** (PostgreSQL). No Prisma/Drizzle — direct Supabase client (`supabase.from('table')`) and TypeScript types in `lib/db/types.ts` |
| **Auth** | **Supabase Auth** (`@supabase/ssr`, `@supabase/supabase-js`) with cookie-based sessions |
| **Code execution** | External service: `https://seacode-runner.onrender.com/execute` (POST JSON `{ language, code }`). Used by `/api/run` and `utils/code-executor.ts` |

---

## 2. Authentication & Roles

- **Auth provider:** Supabase Auth. Login/register via email+password; **TOTP 2FA** is supported (MFA verify at `/login/verify`).
- **Session:** Server-side via `@supabase/ssr`: `createServerClient` in middleware and `createClient()` from `utils/supabase/server` in Server Components/Actions. Client-side: `createBrowserClient` from `lib/supabase.ts` (exported as `supabase`).
- **User profile:** Stored in Supabase table **`profiles`** (e.g. `id`, `full_name`, `avatar_url`, `role`, `xp`). Profile is loaded in **`contexts/auth-context.tsx`** after login and exposed as `user` (id, email, full_name, avatar_url, role, xp).
- **Roles:** `UserRole = "student" | "instructor" | "parent" | "admin"`. Role is stored in:
    - **`profiles.role`** (source of truth after profile fetch)
    - **`user_metadata.role`** at login (used in middleware and post-login redirect)
- **Route protection:** **`middleware.ts`** uses `protectedRoutes` and role allowlists:
    - `/dashboard`, `/classroom` → student, admin
    - `/instructor` → instructor, admin
    - `/admin` → admin
    - `/parent` → parent, admin  
      Unauthenticated users hitting these paths are redirected to `/login`. Authenticated users with wrong role are redirected to their role’s dashboard (e.g. student → `/dashboard`, instructor → `/instructor/dashboard`).  
      **Note:** `/workspace` is not in `protectedRoutes`, so access control for workspace (and any tournament UI) may need to be added if required.

---

## 3. State Management & Data Fetching

- **Server state / API data:** **SWR** (`swr`) with a simple **`fetch`-based fetcher** (e.g. `fetch(url).then(res => res.json())`). Custom hooks live under **`hooks/`**: `use-courses.ts`, `use-sessions.ts`, `use-submissions.ts`, `use-enrollments.ts`, `use-posts.ts`, `use-users.ts`, `use-notifications.ts`, `use-badges.ts`, `use-feedback.ts`, `use-projects.ts`, `use-study-circles.ts`, `use-analytics.ts`. Mutations are done with `fetch` then `mutate()` to revalidate.
- **Auth state:** React Context **`AuthProvider`** in `contexts/auth-context.tsx`; consumed via **`useAuth()`** (user, session, isLoading, signOut, updateUser).
- **No Redux/Zustand** in the stack. **Code/IDE state** is handled by **`CodeProvider`** in `components/providers/code-context.tsx` (used with layout).

---

## 4. Styling System & UI Components

- **CSS:** **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/postcss`). Entry: **`app/globals.css`** (`@import "tailwindcss"`, `@plugin "tailwindcss-animate"`, `@theme` with CSS variables for colors/radius).
- **Component library:** **shadcn/ui** (New York style, `components.json`), built on **Radix UI** primitives and **class-variance-authority (cva)**. Components live in **`components/ui/`** (e.g. Button, Card, Dialog, Tabs, Input, Select, Toast, etc.). Styling uses **`cn()`** from `@/lib/utils` (e.g. `clsx` + `tailwind-merge`).
- **Icons:** **lucide-react**. **Theming:** **next-themes** with `ThemeProvider` (class-based dark/light), `ModeToggle` in root layout.
- **Other UI:** **Framer Motion**, **Sonner** (toast), **Recharts**, **Vaul** (drawer), **cmdk** (command palette), etc.

---

## 5. Database Schema (Key Entities)

Supabase (PostgreSQL) is used directly; there is no Prisma schema. Types are defined in **`lib/db/types.ts`**. Inferred table names (snake_case in DB) and main concepts:

- **User / Profile**
    - **`profiles`**: id (matches auth user), full_name, avatar_url, role, xp, bio, username, country, social_links, updated_at, etc.
    - **`users`** (if present): used in some API routes (e.g. analytics); may be legacy or admin-facing.

- **Course / Learning**
    - **`courses`**: id, title, description, instructor_id, status, thumbnail_url, intro_video_url, created_at, total_students, etc.
    - **`enrollments`**: user_id, course_id, status, progress, etc.
    - **`lessons`**: course/module relation, type (e.g. video, quiz, assignment, live), etc.
    - **`lesson_progress`** / **`lesson_completions`**: user progress per lesson.
    - **`quiz_questions`**, **`assignment_submissions`**, **`exam_submissions`**, **`lesson_completions`**: quizzes, assignments, exams.

- **Live & Meetings**
    - **`live_sessions`**: id, title, course_id, instructor_id, scheduled_at, etc. Used with **LiveKit** for video/audio (see below).

- **Submissions / Grading**
    - **`submissions`**: lesson/course, user, code, status, grade, feedback, ai_grade, submitted_at, etc.
    - **`feedback`**: student/instructor/course, type, content, rating, etc.

- **Community / Social**
    - **`posts`** (or **`community_posts`**), **`community_likes`**, **`community_comments`**, **`community_notifications`**: feed, likes, comments.

- **Other**
    - **`notifications`**, **`badges`**, **`user_badges`**, **`projects`**, **`study_circles`**, **`certificates`**, **`user_notes`**, **`user_tasks`**, **`live_chat_messages`**, **`messages`** (workspace chat), **`tracks`**, **`track_courses`**, **`track_enrollments`**, **`receipts`**.

There is no single “Workspace” table; workspace is **room-based** (e.g. **`/workspace/[roomId]`**), with shared editor and optional **`messages`** table for chat.

---

## 6. Real-Time & APIs

- **REST:** All backend access is via **Next.js API Routes** under **`app/api/``** (REST). No GraphQL.
- **Real-time video/audio:** **LiveKit** is already integrated:
    - **Token:** **`GET /api/livekit?room=&username=&isInstructor=true|false`** returns a LiveKit access token (identity, room, canPublish, canSubscribe, canRemoveParticipant for instructors).
    - **Kick:** **`app/api/livekit/kick/route.ts`** for removing participants.
    - **Client:** **`@livekit/components-react`** and **`livekit-client`**; **`LiveKitRoom`** + **`VideoConference`** in **`components/meeting/meeting-view.tsx`**. Meetings are tied to **`live_sessions`** (id = room id); access is gated by instructor or enrollment.
- **No Socket.io/Pusher/Ably** in the codebase. Real-time today is:
    - **LiveKit** (WebRTC) for meetings.
    - **Supabase Realtime** is available (Supabase client) but not obviously used for app features in the scanned code; could be used for tournaments (e.g. leaderboard, presence).
- **Code execution:** **POST /api/run** (and optionally **/api/run-code**) proxy to the external runner; **`utils/code-executor.ts`** calls the same runner URL for server-side execution.

---

## 7. Project Structure (High-Level)

```
sea-code-academy/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout: AuthProvider, CodeProvider, ThemeProvider, Toaster
│   ├── globals.css               # Tailwind + theme variables
│   ├── page.tsx                  # Landing
│   ├── login/, login/verify/     # Auth + MFA
│   ├── register/
│   ├── dashboard/                # Student dashboard
│   ├── instructor/               # Instructor dashboard, courses, submissions, etc.
│   ├── admin/                    # Admin dashboard, users, courses
│   ├── parent/                   # Parent dashboard
│   ├── classroom/                # Course learning (lessons, assignments, quiz, IDE)
│   ├── courses/[id]/             # Course detail
│   ├── meeting/[id]/             # LiveKit meeting (live_sessions)
│   ├── workspace/                # Collaborative workspace
│   │   ├── page.tsx              # Create/join room
│   │   └── [roomId]/page.tsx     # WorkspaceEditor per room
│   ├── community/, portfolio/, certificates/, settings/
│   └── api/                      # REST API routes
│       ├── livekit/route.ts      # LiveKit token; livekit/kick/
│       ├── run/                  # Code execution proxy
│       ├── courses/, enrollments/, submissions/, sessions/, users/
│       ├── posts/, feedback/, notifications/, badges/, analytics/
│       ├── chat/, classroom-ai/, analyze-code/, projects/, study-circles/
│       └── ...
├── components/
│   ├── ui/                       # shadcn/ui (Button, Card, Dialog, etc.)
│   ├── layout/                   # AppShell, Sidebar, global-watcher
│   ├── auth/                     # LoginForm, RegisterForm
│   ├── meeting/                  # meeting-view (LiveKit)
│   ├── workspace/                # WorkspaceEditor, workspace-chat, workspace-voice
│   ├── classroom/                # classroom layout, tools (real-ide, notes, task-manager), live-chat
│   ├── instructor/, admin/, dashboard/, courses/, tracks/, landing/, portfolio/
│   ├── providers/                # code-context
│   └── theme-provider.tsx, mode-toggle
├── contexts/
│   └── auth-context.tsx          # AuthProvider, useAuth
├── hooks/                        # use-courses, use-sessions, use-submissions, use-users, ...
├── lib/
│   ├── supabase.ts               # Browser client (default export: supabase)
│   ├── db/
│   │   ├── types.ts              # User, Course, Lesson, Enrollment, Submission, LiveSession, ...
│   │   ├── database.ts           # (if used)
│   │   └── seed-data.tsx
│   └── utils.ts                  # cn()
├── utils/
│   ├── supabase/
│   │   ├── server.ts             # createClient() for Server Components/Actions
│   │   └── client.ts
│   └── code-executor.ts         # executeCode() → external runner
├── actions/                      # community.ts (server/community actions)
├── middleware.ts                 # Supabase session + role-based route protection
└── styles/                       # globals.css (if duplicated)
```

---

## Summary for “Real-Time Live Coding Tournament”

- **Auth:** Use **`useAuth()`** and existing **role** (student/instructor/admin). Add any tournament-specific role or “tournament host” flag in **`profiles`** or a new table if needed.
- **Real-time:** Extend **LiveKit** for low-latency voice/video and/or use **Supabase Realtime** for tournament state (timers, scores, who’s in which room). Reuse **`/api/livekit`** token pattern for tournament rooms; consider a dedicated route (e.g. `/api/livekit/tournament`) with room naming and permissions.
- **Code execution:** Reuse **`/api/run`** and **`utils/code-executor.ts`** (same runner). For tournaments, consider rate limiting, timeouts, and per-round submission semantics.
- **Data:** Add tables (e.g. **`tournaments`**, **`tournament_rounds`**, **`tournament_participants`**, **`tournament_submissions`**) and optional **`profiles`** fields; keep using Supabase client + `lib/db/types.ts`.
- **UI:** Follow **Tailwind + shadcn/ui** in **`components/`**; tournament pages can live under **`app/tournament/`** and reuse **AppShell** and **middleware** if you add **`/tournament`** to **protectedRoutes** with the right roles.
- **State:** Use **SWR** for tournament/leaderboard data and **React state or Context** for in-round UI; Supabase Realtime subscriptions can drive live updates.

This should give another AI or developer enough context to design and integrate the Real-Time Live Coding Tournament feature consistently with the rest of Sea Code Academy.
