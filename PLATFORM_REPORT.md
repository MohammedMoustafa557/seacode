# Sea Code Academy — Complete Platform Report
## A-to-Z Product & System Architecture (Senior PM / System Architect Perspective)

*This document is a comprehensive tour of every feature, capability, business logic, and user flow in Sea Code Academy. Use it for roadmap planning, onboarding, or handoff to another AI/system.*

---

## Executive Summary

Sea Code Academy is a **full-stack online learning platform** for programming education. It combines **course delivery** (video, quiz, assignments, final exams), **live video sessions** (LiveKit), **collaborative coding** (workspace), **community** (posts, likes, comments), **tournament/arena** (live coding battles), and an **external knowledge hub** (Stack Overflow, GitHub, Reddit, Dev.to, Medium). The platform serves four roles: **Student**, **Instructor**, **Admin**, and **Parent**.

---

# Part 1: The Student Experience

## 1.1 Authentication & Onboarding

### Login Flow
- **Route:** `/login`
- **Flow:** Email + password → Supabase Auth
- **Role Selection:** User chooses role (student, instructor, parent, admin) at login; stored in `user_metadata.role`
- **MFA (TOTP):** If 2FA is enabled:
  - Redirect to `/login/verify`
  - 6-digit code entry
  - Supabase MFA: `mfa.listFactors()`, `mfa.challenge()`, `mfa.verify()`
- **OAuth:** GitHub OAuth button exists but shows `"Configure GitHub OAuth in Supabase first"` — not wired

### Registration
- **Route:** `/register`
- **Fields:** Email, password, full name, role selection
- **Actions:** `signUp` with `user_metadata.role`
- **Post-registration:** Redirect to role-specific dashboard

### Password Reset
- **Route:** `/forgot-password`

### Auth Verification
- **Route:** `/auth/verified` — post-auth confirmation page

---

## 1.2 Student Dashboard (`/dashboard`)

### Components
| Component | Purpose |
|-----------|---------|
| **DashboardHero** | Welcome banner, user greeting |
| **StatsCards** | Courses in progress, XP, completed lessons, rank |
| **RoadmapWidget** | Learning path / roadmap view |
| **ActiveCourses** | List of enrolled courses with progress |
| **Leaderboard** | XP-based ranking of students |
| **UpcomingLiveSessionCard** | Next live session (from `live_sessions`) |
| **FloatingAITutor** | AI chat bubble (chat, roadmap, quiz, notes, tasks) |

### Data Sources
- **Enrollments:** `enrollments` (status = `active`)
- **Progress:** `lesson_completions`, `enrollments.progress`
- **XP:** `profiles.xp`
- **Leaderboard:** Sorted by XP from `profiles`

---

## 1.3 Course Discovery & Enrollment

### Course Catalog
- **Route:** `/courses`
- **Display:** Grid of courses (title, thumbnail, price, level, instructor)
- **Filtering:** By status, category, level

### Course Detail
- **Route:** `/courses/[id]`
- **Content:** Full description, modules, lessons preview, pricing
- **Enrollment Logic:**
  - If `enrollment.status === 'active' || 'completed'` → show **"Continue Learning"** → `/classroom/[id]`
  - Else → show **"Enroll Now"** (or link to `/checkout/[id]` on landing)

### Enrollment Flow
Two primary paths:

**A. Direct Enrollment (no payment gate)**
- `course-action.tsx`, `course-grid.tsx`:
- On "Enroll Now" → opens **Manual Payment Dialog**
- User enters: transaction ID, sender number, optional receipt upload
- Receipt upload: Supabase Storage bucket `receipts` → `user_id/timestamp.ext`
- Insert into `enrollments`:
  - `status: 'pending'` (wait for admin approval)
  - `transaction_id`, `payment_method: 'Manual (senderNumber)'`, `receipt_url`
- Toast: "Request Submitted! Wait for admin approval."
- Admin approves via `admin_update_enrollment_status` RPC → `status: 'active'`

**B. API Enrollment (immediate)**
- `POST /api/enrollments` inserts with `status: 'active'` directly (no approval)
- Used when no payment gate (e.g., free courses, dev flows)

### Checkout Page
- **Route:** `/checkout/[courseId]` — **referenced in UI but route not found** (404 in current codebase)
- Landing/course links point here; may be placeholder for future Stripe integration

---

## 1.4 Classroom — Learning Experience (`/classroom/[courseId]`)

### Layout Structure
- **ClassroomLayout** — Resizable panels: sidebar (modules/lessons) + main content
- **Lesson URL:** `/classroom/[id]?lesson=[lessonId]`

### Lesson Types & Rendering

| Type | Component | Behavior |
|------|-----------|----------|
| **video** | VideoPlayer | HLS.js for streaming; Bunny CDN; completion triggers RPC |
| **article** | Content display | Markdown/HTML content |
| **quiz** | TasksQuiz | Multiple choice; compares to `lesson.quiz_correct_answer` |
| **assignment** | AssignmentSubmission | Text/link submission → `assignment_submissions` |
| **final_exam** | FinalExam | Multi-question exam from `quiz_questions` |

### Video Player
- **Source:** Bunny CDN (video URL from lesson)
- **Completion:** Calls Supabase RPC `complete_lesson(p_lesson_id)` → updates `lesson_completions`, awards 10 XP
- **onVideoEnd:** Marks lesson complete, triggers confetti

### Quiz
- **Action:** `submitQuizAnswer` (server action)
- **Logic:** Compares `selectedAnswerId` with `lesson.quiz_correct_answer`
- **Correct:** +10 XP via `increment_xp` RPC; upserts `lesson_completions` with `quiz_passed: true`
- **Incorrect:** No XP; result saved for analytics

### Assignment
- **Action:** `submitAssignment` (server action)
- **Content:** Text (min 10 chars) or link (GitHub/Replit/CodePen)
- **Storage:** `assignment_submissions` + `lesson_completions.assignment_submitted_at`
- **XP:** +25 for any submission (via `increment_xp` RPC)

### Final Exam
- **Questions:** From `quiz_questions` where `lesson_id` = final_exam lesson
- **Question types:** Multiple choice, text, code, file upload
- **Auto-scoring:** MC only; text/code/file → manual
- **Submission:** Upserts `exam_submissions`:
  - `passed: false` initially
  - `status: 'pending_review'`
  - `score` from auto-scored portion
- **Instructor grading:** Updates `passed` (≥50% = pass), `status: 'graded'`
- **Retake:** Optional `allow_retake` flag

### Classroom Tools (Sidebar)
| Tool | Purpose |
|------|---------|
| **Real IDE** | Monaco editor, code execution (HTML/CSS/JS/React/Node), preview |
| **ClassroomAI** | AI hints via `/api/classroom-ai` (Gemini, code context) |
| **Notes** | Student notes (persisted) |
| **Task Manager** | Todo list + focus timer |

### Additional Classroom Features
- **LiveChat** — Messages in `live_chat_messages` (per lesson/course)
- **CourseRecommendation** — Suggests next course (`next_course_id`)
- **AIGrader** — AI-assisted grading for assignments

---

## 1.5 Progress Tracking

### Data Model
- **enrollments:** `progress` (0–100), `current_lesson_id`, `completed_at`
- **lesson_completions:** Per user/lesson (quiz_passed, assignment_submitted_at, completed_at)
- **profiles:** `xp` — cumulative from quiz (+10), assignment (+25), video (+10)

### RPCs
- `complete_lesson(p_lesson_id)` — Video completion; updates progress, enrollments, awards XP
- `increment_xp(user_id_param, xp_to_add)` — Quiz/assignment XP

---

## 1.6 Certificates

### List
- **Route:** `/certificates`
- **Source:** `certificates` table (issued_at, certificate_code, course relation)

### Per-Course Certificate
- **Route:** `/certificates/[courseId]`
- **Eligibility:** `exam_submissions` where `passed = true` for that course
- **Data:** Student name, course title, completion date, score, certificate ID
- **Download:** Print-friendly layout; `window.print()` for PDF
- **Verification URL:** `https://seacode.tech/verify/{certificateId}` (placeholder)

---

## 1.7 Community (`/community`)

- **Feed:** `community_posts` (or legacy `posts`)
- **Actions:** Create post, like (`community_likes`), comment (`community_comments`)
- **Server:** `actions/community.ts` — `getFeedPosts`, createPost, likePost, addComment
- **Notifications:** `community_notifications` for likes/comments

---

## 1.8 Portfolio (`/portfolio`)

- **Profile:** `profiles` (full_name, avatar, bio, social links, github_url)
- **Projects:** `projects` table (title, description, thumbnail, github_url, demo_url, tech_stack)
- **Actions:** `app/portfolio/actions.ts` — CRUD for profile and projects via Supabase

---

## 1.9 Workspace — Collaborative Coding (`/workspace`)

### Create/Join Room
- **Route:** `/workspace` — Create or join room by ID
- **Room:** `/workspace/[roomId]`

### Features
- **Monaco Editor:** Shared code, multi-language (HTML, React, Node.js, etc.)
- **Real-time:** Supabase Realtime `broadcast` for `cursor-move`, `code-change`
- **Shared script:** `shared-script-{roomId}` channel
- **Chat:** `messages` table (room-scoped)
- **Voice:** `WorkspaceVoice` component (audio)

---

## 1.10 Live Meetings (`/meeting/[id]`)

- **Source:** `live_sessions` (id = room id)
- **Access:** Instructor or enrolled student
- **Token:** `GET /api/livekit?room=&username=&isInstructor=`
- **Client:** LiveKit Room — video, audio, screen share, chat, participant list
- **Kick:** `/api/livekit/kick` — `RoomServiceClient.removeParticipant`

---

## 1.11 Tracks (`/tracks`)

- **Data:** `tracks`, `track_courses`, `track_enrollments`
- **Enrollment:** Manual payment dialog (receipt upload, transaction ID)
- **Statuses:** `pending_approval` → admin approves → `approved` / `active`

---

## 1.12 Roadmap (`/roadmap`)

- Learning path / roadmap view (referenced in dashboard, AI chat)

---

## 1.13 Settings (`/settings`)

- Tabs: Profile, Appearance, Payments
- **Profile:** full_name, avatar, bio, github, linkedin, etc.
- **Payments:** Stripe integration placeholder (UI only)
- **MFA:** Enable/disable TOTP via `app/settings/mfa-actions.ts`

---

## 1.14 Arena & Tournament

### Knowledge Hub (External)
- **Route:** `/arena/community` (sidebar label: "Knowledge Hub")
- **Table:** `ExternalKnowledgeHub`
- **Sources:** Stack Overflow, GitHub Issues, Reddit, Dev.to, Medium
- **Fields:** title_en, content_en, title_ar, summary_ar, ai_explanation, tags, source_url
- **Filter:** By platform (stackoverflow, devto, github_discussions, medium, reddit_tech)
- **Detail:** `/arena/community/[id]` — Related problems, Ask AI button

### Tournament
- **Route:** `/tournament` — Lobby of tournaments
- **Admin:** `/tournament/admin`
- **Arena:** `/tournament/arena/[matchId]` — Live coding match
- **Tables:** `tournaments`, `tournament_participants`, `tournament_rounds`, `tournament_submissions`
- **Statuses:** pending, in_progress, finished
- **AI:** `app/tournament/ai-actions.ts` — Generates test code, challenge descriptions

---

# Part 2: The Admin / Instructor Experience

## 2.1 Instructor Dashboard (`/instructor/dashboard`)

- **Stats:** Active courses, total students, pending reviews
- **Recent submissions:** From `submissions` where status = `pending`

---

## 2.2 Course Management

### Create Course
- **Route:** `/instructor/create-course`
- **Component:** `create-course-view.tsx`, `course-builder.tsx`
- **Tables:** `courses`, `modules`, `lessons`, `quiz_questions`

### Edit Course
- **Route:** `/instructor/edit/[id]`
- **Builder:** Drag-and-drop modules/lessons (@dnd-kit)
- **Lesson types:** video, article, quiz, assignment, final_exam
- **Video upload:** `POST /api/bunny/create-video` → Bunny CDN (creates video, returns upload URL + key)

### Course Builder
- **Modules:** Order, title, description
- **Lessons:** Type, title, duration, content, video URL, quiz options, assignment description
- **Quiz questions:** Multiple choice, text, code, file_upload; `correct_answer` for MC

---

## 2.3 Grading

### Global Grading Center
- **Route:** `/instructor/grading`
- **View:** `GlobalGradingView`
- **Source:** `exam_submissions` where `status = 'pending_review'`
- **Action:** Set `passed` (≥50% = pass), `status: 'graded'`

### Per-Lesson Submissions
- **Route:** `/instructor/submissions/[id]`
- **Source:** `submissions` (assignment/code submissions)
- **Statuses:** pending, approved, rejected

---

## 2.4 Live Sessions
- **Route:** `/instructor/live-sessions`
- **Schedule:** `schedule-live-session-form.tsx` — inserts into `live_sessions`
- **Fields:** title, course_id, scheduled_at, duration, type

---

## 2.5 Tracks Management
- **Route:** `/instructor/tracks`, `/instructor/tracks/[id]`
- **Component:** `track-management.tsx`
- **Tables:** `tracks`, `track_courses`, `track_enrollments`

---

## 2.6 Messages
- **Route:** `/instructor/messages`

---

## 2.7 Instructor Settings
- **Route:** `/instructor/settings`
- **Payment info:** Stripe placeholder

---

## 2.8 Admin Dashboard (`/admin/dashboard`)

### Components
- **Pending Payments:** `get_pending_enrollments_for_admin` RPC
- **Actions:** Approve / Reject → `admin_update_enrollment_status` RPC
- **Stats:** Revenue, students, pending count
- **System Alerts:** Placeholder alerts
- **Course Performance:** Mock/static data

### Admin Routes
| Route | Purpose |
|-------|---------|
| `/admin/users` | User management, delete users |
| `/admin/courses` | Course management, delete courses |
| `/admin/analytics` | Analytics dashboard |
| `/admin/settings` | Admin settings |
| `/admin/payments` | Sidebar link — payments (logic in dashboard-view) |

---

## 2.9 Parent Dashboard (`/parent/dashboard`)

- **ChildOverview:** Uses `linkedStudentIds[0]` from parent profile
- **Data:** Child's XP, level, enrollments, rank
- **AttendanceChart:** Attendance visualization
- **ParentNotifications:** Notifications for parent
- **GradesTable:** Child's grades

### Parent Routes
- `/parent/courses`, `/parent/progress`, `/parent/feedback`, `/parent/settings`

---

# Part 3: Core Modules & Business Logic

## 3.1 Authentication

- **Provider:** Supabase Auth
- **Session:** Cookie-based (`@supabase/ssr`), server + client
- **Profile:** `profiles` table synced after login
- **Roles:** student, instructor, parent, admin

---

## 3.2 Payment / Enrollment

| Mode | Flow |
|------|------|
| **Manual** | User submits receipt + transaction ID → `enrollments.status = 'pending'` → Admin approves → `active` |
| **Direct API** | `POST /api/enrollments` → `status: 'active'` (no gate) |
| **Stripe** | UI placeholders only; not implemented |

### Receipts
- **Storage:** Supabase `receipts` bucket
- **Path:** `user_id/timestamp.ext` or `tracks/user_id/...`
- **Admin:** Reviews via dashboard pending list, can view `receipt_url`

---

## 3.3 Code Execution

- **Primary:** `POST /api/run` → `https://seacode-runner.onrender.com/execute` (`{ language, code }`)
- **Alternative:** `POST /api/run-code` → Piston API (emkc.org)
- **Server:** `utils/code-executor.ts` — same runner URL for server-side execution
- **HTML/CSS:** Rendered in iframe, not sent to runner

---

## 3.4 Exam & Quiz Evaluation

### Quiz
- Correct answer: `lesson.quiz_correct_answer === selectedAnswerId`
- XP: 10 if correct
- Stored: `lesson_completions.quiz_passed`

### Final Exam
- MC: Auto-scored
- Text/Code/File: Manual grading
- Pass: score ≥ 50%
- Certificate: Only when `exam_submissions.passed = true`

---

## 3.5 External Knowledge Hub

### Table: `ExternalKnowledgeHub`
- **Sources:** stackoverflow, devto, github_discussions, medium, reddit_tech
- **Sync:** Cron `GET /api/cron/sync-questions` (protected by `CRON_SECRET`)
- **Flow:**
  1. Fetch Stack Overflow (5 hot React questions + answers)
  2. Fetch GitHub Issues (5 closed JS bugs)
  3. Fetch Reddit (5 tech posts)
  4. AI enrichment (Gemini): `title_ar`, `summary_ar`
  5. Upsert to `ExternalKnowledgeHub` on `external_id`

### Setup
- `GET /api/cron/sync-questions/setup` — Creates table and enum if missing

---

## 3.6 AI Features

| Endpoint | Purpose |
|----------|---------|
| `/api/chat` | Dashboard AI tutor (Gemini); context: user, courses, code, roadmap, quiz, notes, tasks |
| `/api/classroom-ai` | Classroom hints (code/terminal context) |
| `/api/analyze-code` | Code analysis (Gemini, user context) |

### Chat Actions (JSON responses)
- `action: "roadmap"` — Learning path
- `action: "code"` — Code snippet for IDE
- `action: "quiz"` — Quiz generation
- `action: "notes"` — Open notes
- `action: "tasks"` — Open task manager

---

# Part 4: Hidden / Technical Features

## 4.1 Database Relations (Supabase)

### Core Tables
| Table | Key Relations |
|------|---------------|
| profiles | id = auth.users.id |
| courses | instructor_id → profiles |
| modules | course_id → courses |
| lessons | module_id → modules |
| enrollments | user_id, course_id; unique (user_id, course_id) |
| lesson_completions | user_id, lesson_id; unique (user_id, lesson_id) |
| quiz_questions | lesson_id → lessons |
| assignment_submissions | user_id, lesson_id, course_id |
| exam_submissions | user_id, lesson_id, course_id |
| submissions | lesson_id, user_id, course_id |
| live_sessions | course_id, instructor_id |
| certificates | course relation |
| community_posts, community_likes, community_comments | user_id, post_id |
| ExternalKnowledgeHub | Standalone |
| receipts | Via storage; enrollment links via enrollments |

### RPCs
- `complete_lesson(p_lesson_id)` — Video completion
- `increment_xp(user_id_param, xp_to_add)` — Quiz/assignment XP
- `get_pending_enrollments_for_admin()` — Pending manual enrollments
- `admin_update_enrollment_status(action, enrollment_id)` — Approve/reject

---

## 4.2 RLS / Security

- **Migration:** Only `20240320000000_external_knowledge_hub.sql` in repo — no explicit RLS policies in migrations
- **Auth:** Middleware + Supabase session; API routes use `createClient` / `getUser()`
- **Portfolio:** Comment mentions "RLS هيحميك" (RLS protects) — RLS likely configured in Supabase dashboard, not in codebase

---

## 4.3 Middleware

- **Protected routes:**
  - `/dashboard`, `/classroom` → student, admin
  - `/instructor` → instructor, admin
  - `/admin` → admin
  - `/parent` → parent, admin
- **Unauthenticated:** Redirect to `/login`
- **Wrong role:** Redirect to role dashboard (student→`/dashboard`, instructor→`/instructor/dashboard`, etc.)
- **Matcher:** Excludes `_next/static`, `_next/image`, `favicon.ico`, `login`, `register`, `forgot-password`

---

## 4.4 Automated Processes

| Process | Trigger | Purpose |
|---------|---------|---------|
| **Knowledge Hub Sync** | `GET /api/cron/sync-questions` (CRON_SECRET) | Fetch SO/GH/Reddit, AI enrich, upsert ExternalKnowledgeHub |
| **Setup Sync** | `GET /api/cron/sync-questions/setup` | Create ExternalKnowledgeHub table if missing |

---

## 4.5 Real-Time

- **LiveKit:** WebRTC for meetings
- **Supabase Realtime:** Workspace (cursor, code broadcast), live chat, recent submissions subscription
- **No Socket.io/Pusher/Ably**

---

# Part 5: Tech Stack Summary

## Frontend
| Category | Technology |
|----------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19 |
| Styling | Tailwind CSS v4, shadcn/ui (Radix, CVA) |
| State | SWR (data), React Context (Auth, Code) |
| Icons | lucide-react |
| Motion | Framer Motion |
| Editor | Monaco (@monaco-editor/react) |
| Video | HLS.js, Bunny CDN |
| Charts | Recharts |
| Real-time UI | @livekit/components-react |

## Backend
| Category | Technology |
|----------|------------|
| API | Next.js API Routes (REST) |
| Server Actions | Yes (quiz, assignment, community) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth, @supabase/ssr |
| Code Execution | External: seacode-runner.onrender.com, Piston API |
| AI | Google Gemini (@google/generative-ai) |
| Video Hosting | Bunny CDN |

## DevOps / Infrastructure
- Vercel Analytics
- Vercel (implied by Analytics)

---

# Appendix: Key File Reference

| Domain | Files |
|--------|-------|
| Auth | `middleware.ts`, `contexts/auth-context.tsx`, `components/auth/login-form.tsx` |
| Dashboard | `app/dashboard/page.tsx`, `components/dashboard/*` |
| Classroom | `app/classroom/[id]/page.tsx`, `components/classroom/classroom-layout.tsx` |
| Quiz/Exam | `app/actions/quiz-actions.ts`, `app/actions/assignment-actions.ts`, `components/classroom/final-exam.tsx` |
| Code Run | `app/api/run/route.ts`, `utils/code-executor.ts` |
| LiveKit | `app/api/livekit/route.ts`, `app/meeting/[id]/page.tsx` |
| Workspace | `components/workspace/workspace-editor.tsx` |
| Knowledge Hub | `app/arena/community/page.tsx`, `supabase/migrations/20240320000000_external_knowledge_hub.sql` |
| Cron Sync | `app/api/cron/sync-questions/route.ts` |
| Grading | `components/instructor/global-grading-view.tsx` |
| Types | `lib/db/types.ts` |

---

*End of Report — Sea Code Academy Platform Audit*
