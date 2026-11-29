---
name: 'Cerebrum'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'layered SPA'
scope: 'Full Cerebrum system — React UI / Vercel API / Supabase data'
status: final
created: '2026-11-29'
updated: '2026-11-29'
binds: [FR-1 through FR-24, NFR-1 through NFR-12]
sources:
  - _bmad-output/planning-artifacts/prds/prd-Cerebrum-2026-11-29/prd.md
  - _bmad-output/planning-artifacts/epics.md
companions: []
---

# Architecture Spine — Cerebrum

## Design Paradigm

**Layered SPA.** Three layers with strict top-down dependency:

```
React UI  →  /api/* (Vercel Serverless Functions)  →  Supabase (Postgres + Auth)
```

- UI layer renders and handles user interaction; never touches the DB directly.
- API layer owns all server-side logic: LLM calls, scoring, streak calculation, admin auth, rate limiting.
- Data layer is Supabase: Postgres for all persistent state, Supabase Auth for student identity.

Namespaces map directly to directories (see Structural Seed).

## Invariants & Rules

### AD-1 — UI layer boundary

- **Binds:** All React components and hooks
- **Prevents:** Client code reading or writing Supabase Postgres directly; API keys leaking into the browser bundle
- **Rule:** React code may call `/api/*` routes (fetch/axios) and the Supabase Auth SDK (`supabase.auth.*`) only. No direct `supabase.from(...)` DB queries from client-side feature code. All data fetching goes through `/api/*`.

### AD-2 — LLM calls are server-only

- **Binds:** FR-8, FR-19, FR-20, FR-21
- **Prevents:** Gemini/Groq API keys exposed in the browser; uncapped client-side LLM spending
- **Rule:** All calls to `@google/genai` and `groq-sdk` are made exclusively from `/api/quiz.js` and `/api/chat.js`. Keys read from `process.env` only. Never passed to or referenced from any client bundle.

### AD-2a — LLM fallback chain

- **Binds:** FR-8
- **Prevents:** Silent failure when Gemini is down
- **Rule:** `/api/quiz.js` calls Gemini first. On any error or timeout (>15s), retries once with Groq using the identical prompt. If both fail, returns `{ error: "generation_failed" }` — the client shows a retry prompt. No silent empty responses.

### AD-3 — Question Bank is the single source of truth

- **Binds:** FR-8, FR-9, FR-22, FR-24
- **Prevents:** Two concurrent requests generating duplicate question sets for the same topic; LLM called on every quiz load
- **Rule:** `/api/quiz.js` checks `questions` table count for `(subject, unit, quiz_type, topic)` before any LLM call. If count meets threshold (≥20 for Theory, ≥task-count for Practical/Skill), returns DB rows — no LLM call. LLM is called only on cache miss; all generated questions are upserted to DB before the response is returned. The upsert uses `ON CONFLICT DO NOTHING` on `(subject, unit, quiz_type, topic, question_text)` to handle races.

### AD-4 — Row Level Security enforces student data isolation

- **Binds:** FR-13 through FR-18, FR-23
- **Prevents:** One student reading another's quiz history, achievements, or streaks
- **Rule:** RLS is enabled on `quiz_attempts`, `achievements`, `streaks`, `cere_usage`. Student-facing policies: `SELECT/INSERT/UPDATE WHERE student_id = auth.uid()`. Admin reads bypass RLS using the `service_role` key, which is used only in `/api/admin/*` Vercel functions and never sent to the client.

### AD-5 — Admin session is separate from student auth

- **Binds:** FR-3, FR-22, FR-23, FR-24
- **Prevents:** Admin credential leaking into Supabase Auth; student account gaining admin access
- **Rule:** Admin auth is a custom flow: `/api/admin/login` compares `req.body.password` to `process.env.ADMIN_PASSWORD`; on match, signs and returns a short-lived JWT (`process.env.ADMIN_JWT_SECRET`, 4h expiry). All `/api/admin/*` routes verify this JWT in middleware before executing. No Supabase Auth is involved in admin flow.

### AD-6 — IST is the canonical timezone for streak boundaries

- **Binds:** FR-17
- **Prevents:** Streak day boundary computed differently on client vs. server
- **Rule:** All streak day comparisons use `Asia/Kolkata` (UTC+5:30). Day boundary = midnight IST, computed server-side in `/api/quiz.js` after each quiz submission. The client displays the value returned by the API; it does not compute streak boundaries independently.

### AD-7 — Cere rate limit is enforced server-side

- **Binds:** FR-21
- **Prevents:** Client-side bypass of the 10 messages/hour limit
- **Rule:** `/api/chat.js` reads and increments `cere_usage (student_id, window_start, count)` on every call. If `count >= 10` and `window_start` is within the current hour, returns `{ error: "rate_limited" }` without calling Gemini. The client displays the friendly message; it does not gate the request.

### AD-8 — Question entity shape is canonical

- **Binds:** FR-8, FR-10, FR-11, FR-22
- **Prevents:** Gemini, Groq, and admin CRUD producing incompatible question shapes that break the quiz renderer
- **Rule:** Every question — whether LLM-generated or admin-created — must conform to:

```ts
{
  id: uuid,
  subject: string,       // e.g. "COA"
  unit: number,          // 1–5
  quiz_type: "theory" | "practical" | "skill",
  topic: string,
  type: "mcq" | "subjective",
  question: string,
  options: string[] | null,  // null for subjective
  correct_answer: string,
  explanation: string,
  difficulty: "easy" | "medium" | "hard"
}
```

Gemini prompt must specify this JSON schema as the required output format. Admin CRUD form validates against the same shape before upsert.

---

## Consistency Conventions

| Concern | Convention |
|---|---|
| Naming — files | React components: `PascalCase.jsx`; API routes: `kebab-case.js` under `/api/`; hooks: `useCamelCase.js` |
| Naming — DB tables | `snake_case` plural: `questions`, `quiz_attempts`, `achievements`, `streaks`, `cere_usage` |
| IDs | All DB primary keys are UUIDs (`gen_random_uuid()`); never auto-increment integers |
| Dates | Stored as `timestamptz` in UTC; IST conversion happens in API layer only (AD-6) |
| Error shapes | All `/api/*` routes return `{ data: ... }` on success or `{ error: string }` on failure; never naked values |
| Auth header | Student API calls include Supabase Auth JWT as `Authorization: Bearer <token>`; API routes verify via `supabase.auth.getUser(token)` |
| Env vars | All secrets in Vercel env vars; `VITE_` prefix only for public values (Supabase URL, anon key); never `VITE_` for LLM keys or admin secrets |
| State mutation | No optimistic updates for quiz scoring or streak data; always await API confirmation before updating UI |

---

## Stack

| Name | Version |
|---|---|
| Node.js (Vercel runtime) | 22.x |
| React | 19.3.1 |
| Vite | 8.4.0 |
| react-router-dom | 7.18.7 |
| @supabase/supabase-js | 2.119.2 |
| @google/genai | latest stable [ASSUMPTION: exact version; `@google/generative-ai` is deprecated in favour of this package] |
| groq-sdk | 1.6.0 |
| Hosting — frontend | Vercel free tier |
| Hosting — functions | Vercel Serverless Functions (Node 22, `/api/*.js`) |
| Database + Auth | Supabase free tier (Postgres 15, Supabase Auth) |

---

## Structural Seed

```
cerebrum/
  api/                     # Vercel serverless functions (server-side only)
    quiz.js                # FR-8, FR-9: cache-first question serving + Gemini generation
    chat.js                # FR-19–21: Cere chatbot, rate limiting
    admin/
      login.js             # FR-3: admin auth, issues JWT
      questions.js         # FR-22: question CRUD
      students.js          # FR-23: student record search
      seed.js              # FR-24: admin-triggered question pre-seeding
  src/
    pages/                 # Route-level components (one per route)
      Home.jsx             # FR-7: scroll-driven landing
      Dashboard.jsx        # FR-4, FR-14, FR-15: subject cards + performance dashboard
      Subject.jsx          # FR-5: unit/quiz-type navigation
      TopicList.jsx        # FR-6: topic listing with status
      Quiz.jsx             # FR-10, FR-11, FR-12: quiz taking + submission
      Report.jsx           # FR-13: post-quiz performance report
      Achievements.jsx     # FR-16, FR-17, FR-18: badges + streak + calendar
      AdminPanel.jsx       # FR-22–24: admin UI
    components/            # Shared UI components
      CereWidget.jsx       # FR-19–21: chatbot floating widget
      SubjectCard.jsx      # FR-4: reusable subject card
      HeatmapCalendar.jsx  # FR-18: 90-day activity heatmap
      AchievementOverlay.jsx # FR-16: unlock animation overlay
    hooks/
      useQuiz.js           # quiz state + submission logic
      usePerformance.js    # performance report + dashboard data
      useAchievements.js   # achievement + streak state
    lib/
      supabaseClient.js    # supabase-js client init (anon key only)
      apiClient.js         # typed wrappers for all /api/* calls
  public/
  vercel.json              # routes config (SPA fallback + function rewrites)
  .env.local               # local dev only; never committed
```

### System Context Diagram

```mermaid
graph TD
    Student["👤 Student (Browser)"]
    Admin["🔑 Admin (Browser)"]
    Vercel["Vercel\n(React SPA + /api/* Functions)"]
    Supabase["Supabase\n(Postgres + Auth)"]
    Gemini["Google Gemini API\n(free tier)"]
    Groq["Groq API\n(free tier fallback)"]

    Student -->|HTTPS| Vercel
    Admin -->|HTTPS /admin| Vercel
    Vercel -->|Supabase JS SDK| Supabase
    Vercel -->|@google/genai| Gemini
    Vercel -->|groq-sdk fallback| Groq
    Supabase -.->|RLS enforced| Supabase
```

### Core Data Model

```mermaid
erDiagram
    USERS ||--o{ QUIZ_ATTEMPTS : "makes"
    USERS ||--o{ ACHIEVEMENTS : "earns"
    USERS ||--|| STREAKS : "has"
    USERS ||--o{ CERE_USAGE : "tracks"
    QUESTIONS ||--o{ QUIZ_ATTEMPTS : "answered in"

    USERS {
        uuid id PK
        string email
        timestamptz created_at
    }
    QUESTIONS {
        uuid id PK
        string subject
        int unit
        string quiz_type
        string topic
        string type
        string question
        jsonb options
        string correct_answer
        string explanation
        string difficulty
        timestamptz created_at
    }
    QUIZ_ATTEMPTS {
        uuid id PK
        uuid student_id FK
        string subject
        int unit
        string quiz_type
        string topic
        int score
        jsonb answers
        timestamptz attempted_at
    }
    ACHIEVEMENTS {
        uuid id PK
        uuid student_id FK
        string achievement_key
        timestamptz earned_at
    }
    STREAKS {
        uuid student_id PK FK
        int current_streak
        int longest_streak
        date last_quiz_date_ist
    }
    CERE_USAGE {
        uuid student_id PK FK
        timestamptz window_start
        int count
    }
```

### /api/quiz Flow

```mermaid
flowchart TD
    A[Client: GET /api/quiz] --> B{Questions in DB\n≥ threshold?}
    B -->|Yes| C[Shuffle & return from DB]
    B -->|No| D[Call Gemini API]
    D -->|Success| E[Upsert to DB]
    E --> C
    D -->|Fail| F[Call Groq fallback]
    F -->|Success| E
    F -->|Fail| G[Return error: generation_failed]
```

---

## Capability → Architecture Map

| Capability / FR | Lives in | Governed by |
|---|---|---|
| Student auth (FR-1, FR-2) | `src/pages/`, Supabase Auth SDK | AD-1, AD-4 |
| Admin auth (FR-3) | `/api/admin/login.js` | AD-5 |
| Subject navigation (FR-4–FR-7) | `src/pages/Dashboard.jsx`, `Subject.jsx`, `TopicList.jsx` | AD-1 |
| Question generation (FR-8) | `/api/quiz.js` | AD-2, AD-2a, AD-3, AD-8 |
| Question serving (FR-9) | `/api/quiz.js` | AD-3, AD-8 |
| Quiz interaction (FR-10, FR-11, FR-12) | `src/pages/Quiz.jsx`, `src/hooks/useQuiz.js` | AD-1, AD-8 |
| Performance report (FR-13) | `src/pages/Report.jsx`, `/api/quiz.js` (saves attempt) | AD-1, AD-4 |
| Performance dashboard (FR-14, FR-15) | `src/pages/Dashboard.jsx`, `src/hooks/usePerformance.js` | AD-1, AD-4 |
| Achievements + streaks (FR-16, FR-17, FR-18) | `/api/quiz.js` (awards on submit), `src/pages/Achievements.jsx` | AD-4, AD-6 |
| Cere chatbot (FR-19–FR-21) | `/api/chat.js`, `src/components/CereWidget.jsx` | AD-2, AD-7 |
| Admin Question CRUD (FR-22) | `/api/admin/questions.js`, `src/pages/AdminPanel.jsx` | AD-5, AD-8 |
| Admin student search (FR-23) | `/api/admin/students.js` | AD-5, AD-4 |
| Admin question seeding (FR-24) | `/api/admin/seed.js` | AD-5, AD-3 |

---

## Deferred

- **Component library choice** — shadcn/ui, Radix, or hand-rolled CSS; decided per-story, no cross-story consistency risk given single dev.
- **Animation library** — Framer Motion vs. CSS-only scroll animations; story-level decision (FR-7, FR-16).
- **Supabase Edge Functions** — not needed for v1; all logic fits in Vercel functions.
- **Question generation concurrency** — if two students hit the same uncached topic simultaneously, both trigger generation; `ON CONFLICT DO NOTHING` (AD-3) prevents duplicates but may generate twice. Acceptable for a college project; a lock/mutex is deferred to v2.
- **Heatmap library** — `react-calendar-heatmap` or hand-rolled SVG; story-level (FR-18).
- **Testing** — no test framework mandated; scope is a solo college build.
- **CI/CD pipeline** — Vercel auto-deploys on push to main; no additional pipeline needed.
- **Supabase table migrations** — managed manually via Supabase dashboard for v1; no migration tool prescribed.
