# Epic 2 Context: Navigation, Quiz Engine & Content

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver the full core product loop: an animated home page with subject cards, drill-down navigation to units/quiz types/topics, on-demand question generation via Gemini (cached to Supabase on first access, served from DB thereafter), and complete MCQ + Subjective quiz taking with submission and scoring. After this epic, a student can open the site, pick a topic, answer questions, and get a score. All subsequent epics build on this loop.

## Stories

- Story 2.1: Animated Home Page & Subject Dashboard
- Story 2.2: Unit, Quiz Type & Topic Navigation
- Story 2.3: Quiz Engine — Question Generation & Serving
- Story 2.4: MCQ + Subjective Quiz Taking & Submission

## Requirements & Constraints

- Six subjects are hard-coded (not DB-driven): **Applied Mathematics (AM), Web Technology (WT), Computer Organization & Architecture (COA), Programming using C and C++ (PCC), Software Engineering (SE), AI Engineering (AIE)**. Each has 5 units.
- Quiz types: Theory for every subject. Practical and Skill for AM, WT, PCC, SE and COA (COA tasks P1–P4 / S1–S4 are confirmed, no warnings in the UI). AIE is Theory only; its Practical/Skill are hidden, not grayed out.
- Topic list must follow syllabus order and show status: Not Attempted / Completed (with last score + date). Status is derived from `quiz_attempts` for the authenticated student.
- Home page must use scroll-driven animation (CSS `animation-timeline: scroll()` or IntersectionObserver) to reveal subject cards. Must degrade gracefully if JS is slow or disabled.
- Subject cards show % topics attempted; cards scale/shadow on hover.
- Layout is responsive: 16px minimum side gutter, no horizontal scroll at any breakpoint.
- Color palette must be vibrant and fun — no gray enterprise blues (UX-DR4).
- Quiz screen: distraction-free, question number indicator, no answer reveal until full submission.
- MCQ: single-select per question, changeable before submission, correct answer hidden until submission.
- Subjective: free-text textarea, model answer hidden until after submission, student self-marks "Got it" / "Needs work" post-submission.
- MCQ score = (correct / total MCQ) × 100. Subjective score from self-assessment.
- Quiz attempt (answers, score, timestamp, subject/unit/type/topic) must be saved to `quiz_attempts` before the student is taken to the Report page.
- `/api/quiz` checks DB first (≥20 questions for Theory, ≥task-count for Practical/Skill). On cache miss: calls Gemini → on fail calls Groq → on both fail returns `{ error: "generation_failed" }`. All generated questions upserted to DB before serving. ON CONFLICT DO NOTHING on (subject, unit, quiz_type, topic, question) to handle concurrent requests.
- Difficulty distribution: 40% Easy / 40% Medium / 20% Hard per topic in the LLM prompt.
- Questions are shuffled server-side before being returned.
- DB query must return in <500ms under normal Supabase free-tier load.
- Student API calls must pass the Supabase Auth JWT as `Authorization: Bearer <token>`. API routes verify via `supabase.auth.getUser(token)`. Never trust the student_id from the client.

## Technical Decisions

**Layer rule (AD-1):** React components call `/api/*` routes only. No `supabase.from()` from client code. All data goes through API routes.

**LLM calls are server-only (AD-2):** `@google/genai` and `groq-sdk` called exclusively from `/api/quiz.js`. Keys read from `process.env` only.

**Fallback chain (AD-2a):** Gemini first. On error/timeout (>15s), retry with Groq (identical prompt). Both fail → `{ error: "generation_failed" }`.

**Question Bank as source of truth (AD-3):** DB-first; LLM only on cache miss; upsert with conflict handling.

**Question shape (AD-8):** Every question must conform to:
```json
{
  "id": "uuid",
  "subject": "COA",
  "unit": 2,
  "quiz_type": "theory",
  "topic": "Instruction Set Architecture",
  "type": "mcq",
  "question": "...",
  "options": ["A", "B", "C", "D"],
  "correct_answer": "B",
  "explanation": "...",
  "difficulty": "easy"
}
```
`options` is `null` for subjective questions. Gemini prompt must specify this schema as the required output format.

**Row Level Security (AD-4):** `questions` table is public read (no RLS needed — questions are shared). `quiz_attempts` has RLS: `SELECT/INSERT WHERE student_id = auth.uid()`. Use service_role key only in server functions, never client.

**DB tables to create in this epic:**
- `questions` — canonical question store (shared, no RLS)
- `quiz_attempts` — per-student attempt history (RLS enabled)

**API routes to create:**
- `GET /api/quiz?subject=&unit=&type=&topic=` — cache-first question serving + generation
- `POST /api/submit` — save attempt, return score (streak update deferred to Epic 3)

**New pages:**
- `src/pages/Home.jsx` — replace Epic 1 placeholder with animated version
- `src/pages/Dashboard.jsx` — replace placeholder with subject cards grid
- `src/pages/Subject.jsx` — unit/quiz-type navigation
- `src/pages/TopicList.jsx` — topic listing with status
- `src/pages/Quiz.jsx` — MCQ + subjective quiz taking
- `src/pages/Report.jsx` — post-quiz score display (full report in Epic 3)

**New routes to add to App.jsx:**
- `/subject/:subjectId` → Subject.jsx
- `/subject/:subjectId/:unit/:quizType` → TopicList.jsx
- `/quiz/:subjectId/:unit/:quizType/:topic` → Quiz.jsx
- `/report/:attemptId` → Report.jsx

**Packages to install:**
- `@google/genai` (Gemini SDK — new package, not deprecated `@google/generative-ai`)
- `groq-sdk`

**Error shapes:** All `/api/*` routes return `{ data: ... }` on success or `{ error: string }` on failure.

**Env vars needed (new for Epic 2):**
- `GEMINI_API_KEY` — server-side only, never `VITE_` prefixed
- `GROQ_API_KEY` — server-side only

## UX & Interaction Patterns

- Home page: hero section visible immediately on load; subject cards revealed as user scrolls (IntersectionObserver with CSS transition or CSS scroll-driven animation).
- Subject cards: show subject name, unit count (5), % topics attempted. Scale + drop shadow on hover.
- Topic list: status badge per topic (pill: "Not Attempted" gray / "Completed" green with score + date).
- Quiz screen: one question at a time OR all questions on one page (story-level decision). Question number shown (e.g. "Question 3 of 15"). Submit button only appears when all questions answered.
- MCQ: radio-button style options (custom styled). Selected option highlighted. Can click again to change before submit.
- Subjective: `<textarea>` with no word limit. Model answer card revealed below after submission. Self-mark buttons: "Got it ✓" / "Needs work ✗".
- After submission: loading state while score is computed and attempt saved, then redirect to `/report/:attemptId`.
- Vibrant color palette — accent colors already established in `src/index.css` (`--accent: #7c6af7`). Extend with subject-specific accent colors if desired.

## Cross-Story Dependencies

- Story 2.1 (Home + Dashboard) replaces Epic 1 placeholder pages. App.jsx routing already handles `/` and `/dashboard`.
- Story 2.2 (Subject/Unit/Topic nav) depends on 2.1's subject list being defined (hard-coded constant).
- Story 2.3 (Quiz Engine) must create the `questions` DB table and `/api/quiz` route before 2.4 can serve questions.
- Story 2.4 (Quiz Taking) depends on 2.3 for questions and must create `quiz_attempts` table + `/api/submit` route. Report page in this epic is a lightweight score display — full performance analytics come in Epic 3 Story 3.1.
- Epic 1 auth layer (ProtectedRoute, supabaseClient, apiClient) is already in place and must be used as-is.
- Supabase JWT must be passed to all new `/api/*` routes. The `apiClient.js` `apiFetch` wrapper needs updating to include the `Authorization` header from `supabase.auth.getSession()`.
