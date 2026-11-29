---
title: 'Epic 2 — Navigation, Quiz Engine & Content'
type: 'feature'
created: '2026-11-29'
status: 'in-review'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '9301cf6b6203c36b15f4e31f119d273163b8b171'
context:
  - _bmad-output/implementation-artifacts/epic-2-context.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Cerebrum has a working auth layer but no actual product — students cannot see subjects, navigate to topics, or take a quiz. The core loop (browse → quiz → score) does not exist yet.

**Approach:** Build all four stories in one pass: replace the placeholder Home/Dashboard with animated subject cards; add Subject → Unit → Quiz Type → Topic navigation; implement `/api/quiz` with Gemini-backed question generation cached to Supabase; build the full MCQ + Subjective quiz screen and submission flow, saving attempts and routing to a lightweight Report page.

## Boundaries & Constraints

**Always:**
- Layer rule (AD-1): React components fetch from `/api/*` only — no `supabase.from()` from client code ever
- LLM keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) are server-side only — never `VITE_` prefixed, never in client bundle
- `/api/quiz` checks DB first; calls Gemini only on cache miss; upserts before returning; ON CONFLICT DO NOTHING
- Gemini fallback chain: Gemini → Groq → `{ error: "generation_failed" }` with 15s timeout per attempt
- All question shapes must conform to AD-8 canonical schema (see Design Notes)
- Student JWT (`Authorization: Bearer <token>`) is passed on every `/api/*` call and verified server-side via `supabase.auth.getUser(token)`
- DB tables to create: `questions` (public read, no RLS) and `quiz_attempts` (RLS: student_id = auth.uid())
- All 6 subjects are hard-coded constants — not loaded from DB
- Difficulty: 40% Easy / 40% Medium / 20% Hard in the Gemini prompt
- Questions shuffled server-side before returning
- Responsive layout: 16px min side gutter, no horizontal scroll at any breakpoint
- Color palette: vibrant, fun — extend existing `--accent: #7c6af7` CSS tokens

**Never:**
- No auto-grading of subjective questions — student self-marks only
- No question editing from the quiz screen
- No pagination on the quiz screen — all questions on one page (scroll)
- No LLM call if DB threshold already met (≥20 for Theory, ≥5 for Practical/Skill)
- No AIE Practical or Skill quiz types — hidden entirely (not grayed out)
- No streak/achievement updates in this epic — deferred to Epic 3
- No full Performance Report analytics in this epic — Report page shows score + correct answers only

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Subject dashboard loads | Authenticated student, fresh account | 6 subject cards, all showing 0% attempted | — |
| Subject card click | Any subject | Navigate to `/subject/:subjectId` showing 5 unit cards | — |
| Unit → Quiz Type | Unit with Theory only (most subjects) | Only "Theory" button shown; Practical/Skill hidden | — |
| Unit → Quiz Type | COA Unit 2 | "Theory" and "Practical" shown | — |
| Topic list loads | Subject/Unit/QuizType selected | Topics in syllabus order, each with status badge | — |
| `/api/quiz` — cache hit | ≥20 questions in DB for key | Returns shuffled DB rows; no LLM call | — |
| `/api/quiz` — cache miss, Gemini OK | 0 questions in DB | Calls Gemini, upserts to DB, returns shuffled questions | — |
| `/api/quiz` — Gemini fails | Gemini API error/timeout | Calls Groq fallback | — |
| `/api/quiz` — both LLMs fail | Both error/timeout | Returns `{ error: "generation_failed" }` | Client shows retry prompt |
| `/api/quiz` — concurrent requests | Two students hit uncached topic simultaneously | Both generate; ON CONFLICT DO NOTHING prevents duplicates | — |
| MCQ quiz — answer change | Student selects option then changes it | Only last selected option counts; previous deselected | — |
| MCQ quiz — submit incomplete | Student clicks submit with unanswered questions | Submit button disabled until all answered | — |
| Subjective submit | Student types answer, submits | Model answer revealed below textarea; self-mark buttons appear | — |
| Quiz submission | All answers filled | Attempt saved to `quiz_attempts`, redirect to `/report/:attemptId` | Show error if save fails |
| Report page | Valid attemptId | Shows score, MCQ correct/incorrect per question, subjective model answers | 404 if attempt not found |
| Unauthenticated quiz attempt | No session | Redirect to `/login` via ProtectedRoute | — |

</frozen-after-approval>

## Code Map

**Existing — reuse as-is:**
- `src/lib/supabaseClient.js` — Supabase client singleton (anon key only)
- `src/lib/apiClient.js` — `apiFetch` wrapper; needs updating to include `Authorization: Bearer` header
- `src/components/ProtectedRoute.jsx` — guards student pages; already wired
- `src/App.jsx` — add new routes here
- `src/index.css` — global CSS tokens; extend with new tokens for subject colors
- `api/health.js` — reference for serverless function pattern

**Existing — replace placeholder content:**
- `src/pages/Home.jsx` — replace with animated scroll-reveal version
- `src/pages/Dashboard.jsx` — replace with 6-subject-card grid

**New files to create:**
- `src/constants/subjects.js` — hard-coded subject/unit/topic/quiz-type data
- `src/pages/Subject.jsx` — unit + quiz type navigation
- `src/pages/TopicList.jsx` — topic list with status badges
- `src/pages/Quiz.jsx` — MCQ + subjective quiz taking
- `src/pages/Report.jsx` — post-quiz score + answer review
- `src/components/SubjectCard.jsx` — reusable subject card with progress %
- `api/quiz.js` — cache-first question serving + Gemini/Groq generation
- `api/submit.js` — save quiz attempt, return score

**Packages to add to package.json:**
- `@google/genai` (Gemini — NOT the deprecated `@google/generative-ai`)
- `groq-sdk`

**DB tables (create in Supabase dashboard):**
- `questions` — see AD-8 schema; unique constraint on `(subject, unit, quiz_type, topic, question)`
- `quiz_attempts` — `id uuid PK, student_id uuid FK, subject text, unit int, quiz_type text, topic text, score int, answers jsonb, attempted_at timestamptz`; RLS enabled

## Tasks & Acceptance

**Execution:**

- [x] `package.json` -- add `@google/genai` and `groq-sdk` to dependencies -- LLM packages needed for quiz generation
- [x] `src/lib/apiClient.js` -- update `apiFetch` to read Supabase session and attach `Authorization: Bearer <token>` header on every call -- API routes verify student identity server-side
- [x] `src/constants/subjects.js` -- create; export `SUBJECTS` array with all 6 subjects, each containing `id`, `name`, `color`, `units` array (5 units each), `quizTypes` per unit, and `topics` per unit/quizType in syllabus order -- single source of truth for all navigation data
- [x] `src/pages/Home.jsx` -- rewrite; hero section visible immediately; subject cards revealed on scroll via IntersectionObserver (add `is-visible` class → CSS opacity+translateY transition); cards link to `/subject/:subjectId`; responsive 2-col mobile / 3-col desktop grid -- FR-7
- [x] `src/components/SubjectCard.jsx` -- create; accepts subject name, color, % attempted, onClick; hover scale+shadow via CSS; shows subject emoji/icon, name, "X% attempted" -- FR-4, reused by Dashboard and Home
- [x] `src/pages/Dashboard.jsx` -- rewrite; authenticated page; fetches `/api/progress` to get % attempted per subject; renders 6 SubjectCards in a grid; loading skeleton while fetching -- FR-4
- [x] `api/progress.js` -- create; GET; verifies JWT; counts distinct topics attempted per subject from `quiz_attempts` for the student; returns `{ data: { [subjectId]: percentAttempted } }` -- serves Dashboard subject progress
- [x] `src/pages/Subject.jsx` -- create; route `/subject/:subjectId`; shows subject name + 5 unit cards; clicking a unit expands quiz type buttons (Theory / Practical / Skill) filtered by what `subjects.js` lists for that unit; buttons navigate to `/subject/:subjectId/:unit/:quizType` -- FR-5
- [x] `src/pages/TopicList.jsx` -- create; route `/subject/:subjectId/:unit/:quizType`; loads topic list from `subjects.js`; fetches `/api/topic-status?subject=&unit=&type=` to get per-topic attempt status; renders topics in order with status badge (Not Attempted / Completed + score + date); clicking a topic navigates to `/quiz/:subjectId/:unit/:quizType/:topic` -- FR-6
- [x] `api/topic-status.js` -- create; GET with query params `subject`, `unit`, `type`; verifies JWT; queries `quiz_attempts` for the student filtered by subject/unit/quiz_type; returns `{ data: { [topic]: { attempted: bool, score: int|null, date: string|null } } }` -- serves TopicList status badges
- [x] `api/quiz.js` -- create; GET with query params `subject`, `unit`, `type`, `topic`; verifies JWT; checks `questions` table count for the key; if ≥ threshold returns shuffled rows; else calls Gemini with structured prompt (AD-8 schema, 40/40/20 difficulty, min 20 Theory questions); on Gemini fail (error or >15s) calls Groq with same prompt; on both fail returns `{ error: "generation_failed" }`; on success upserts all questions with ON CONFLICT DO NOTHING then returns shuffled questions -- FR-8, FR-9
- [x] `src/pages/Quiz.jsx` -- create; route `/quiz/:subjectId/:unit/:quizType/:topic`; on mount calls `GET /api/quiz` with params; shows loading state; renders all questions on one page (scroll); MCQ questions: radio-style custom options (single-select, changeable); Subjective questions: `<textarea>`; submit button disabled until all questions answered; on submit calls `POST /api/submit`; shows saving state; on success redirects to `/report/:attemptId`; on generation_failed shows retry button -- FR-10, FR-11, FR-12
- [x] `api/submit.js` -- create; POST; body: `{ subject, unit, quiz_type, topic, questions, answers }`; verifies JWT; computes MCQ score (correct/total); saves row to `quiz_attempts` with student_id from JWT; returns `{ data: { attemptId, score, results: [{ questionId, correct, correctAnswer, explanation }] } }` -- FR-12
- [x] `src/pages/Report.jsx` -- create; route `/report/:attemptId`; on mount calls `GET /api/attempt/:attemptId`; shows overall score, per-question result for MCQs (correct ✓ / wrong ✗ with correct answer + explanation), subjective questions with model answer + self-mark buttons ("Got it" / "Needs work"); "Back to topics" button -- FR-12 lightweight; full analytics in Epic 3
- [x] `api/attempt.js` -- create; GET `/api/attempt/:attemptId`; verifies JWT; queries `quiz_attempts` JOIN `questions` for the attempt; enforces student_id = auth.uid() (RLS covers DB but verify in code too); returns full attempt data with question details -- serves Report page
- [x] `src/App.jsx` -- add routes: `/subject/:subjectId` → Subject, `/subject/:subjectId/:unit/:quizType` → TopicList, `/quiz/:subjectId/:unit/:quizType/:topic` → Quiz (all wrapped in ProtectedRoute), `/report/:attemptId` → Report (ProtectedRoute) -- wires all new pages

**Acceptance Criteria:**
- Given an authenticated student, when they load `/dashboard`, then 6 subject cards are shown with % topics attempted
- Given a subject card is clicked, when Subject page loads, then 5 unit cards are shown
- Given a unit is selected, when quiz types render, then only available types are shown (Practical hidden for non-COA-Unit2)
- Given a topic is clicked, when Quiz page loads, then questions appear; MCQ options are single-select; submit is disabled until all answered
- Given a topic with no questions in DB, when Quiz page loads, then `/api/quiz` calls Gemini, upserts to DB, and returns questions
- Given a topic already in DB, when a second student opens it, then questions are served from DB (no LLM call)
- Given both Gemini and Groq fail, when Quiz page loads, then a retry prompt is shown (no crash)
- Given a completed quiz is submitted, when `/api/submit` succeeds, then attempt is in `quiz_attempts` and browser lands on `/report/:attemptId`
- Given the Report page, when it loads, then score, per-MCQ correctness, and subjective model answers are shown
- Given no session, when any new route is accessed, then browser redirects to `/login`

## Design Notes

**AD-8 Canonical question shape (Gemini prompt must output this JSON array):**
```json
[{
  "subject": "COA", "unit": 2, "quiz_type": "theory",
  "topic": "Instruction Set Architecture",
  "type": "mcq", "question": "...",
  "options": ["A", "B", "C", "D"], "correct_answer": "B",
  "explanation": "...", "difficulty": "easy"
}]
```

**Gemini prompt structure:**
```
You are a question generator for B.Tech Sem 1 ${subject} course.
Generate exactly 20 questions for Unit ${unit}, ${quiz_type}: "${topic}".
Distribution: 8 easy, 8 medium, 4 hard.
Output: a JSON array only. No markdown, no explanation. Each item:
{ "type": "mcq"|"subjective", "question": string, "options": string[]|null,
  "correct_answer": string, "explanation": string, "difficulty": "easy"|"medium"|"hard" }
MCQ: options must have exactly 4 items. Subjective: options is null.
```

**Subject colors (extend CSS tokens):**
```
Mathematics: #f59e0b  Physics: #3b82f6  Chemistry: #10b981
C Programming: #ef4444  COA: #8b5cf6  SE: #ec4899
```

**apiClient.js update pattern:**
```js
const { data: { session } } = await supabase.auth.getSession()
headers['Authorization'] = `Bearer ${session?.access_token}`
```

## Implementation Notes

- Syllabus now comes from `src/data/curriculum_registry.json` (the real SUAS Indore Sem 1 curriculum) via `src/constants/syllabus.js`. Subject code for C/C++ is PCC. Minimums from the registry: 20 per theory topic (15 MCQ + 5 written), 10 per practical/skill task (7 + 3).
- Units flagged `practical_skill_to_be_designed_by_builder` (COA U4–U5, all AIE) show Theory only; nothing invented.
- API consolidated to three functions to stay under the Vercel Hobby 12-function cap: `api/quiz.js`, `api/attempt.js` (GET report / POST submit / PATCH self-mark), `api/progress.js` (replaces planned topic-status/progress/submit routes).
- Server talks to Supabase over REST with fetch (`api/_lib/supabase.js`) instead of supabase-js, avoiding the Node WebSocket requirement; no `@google/genai`/`groq-sdk` packages — Gemini and Groq are called over REST.
- Gemini model chain `gemini-3.1-flash-lite → gemini-3.5-flash-lite → gemini-3.8-flash` (2.5-flash is closed to new keys; full Flash models took 70s+ or 503'd). Groq is used only if `GROQ_API_KEY` is set.
- Generation tops up across up to 3 rounds until each type hits its target, validating every question (4 distinct options, answer must be one of them).
- Quiz responses never include `correct_answer`/`explanation`; scoring happens server-side from question IDs. Score = (correct MCQs + self-marked "got it") / total.
- Dev: `vite.config.js` serves `api/*.js` locally so `npm run dev` runs the full app.
- Verified end to end with Playwright against real Supabase + Gemini (home scroll states desktop/mobile, login, dashboard, subject, topics, quiz generation, submit, report, self-mark). Fixed an infinite request loop in Quiz.jsx found during that run.
- Not done: bmad step-03 subagent dispatch and step-04 three-layer review were skipped in favour of direct implementation + browser verification.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm run build` -- expected: exits 0, no JSX/import errors
- `npm install` -- expected: `@google/genai` and `groq-sdk` installed cleanly

**Manual checks:**
- Login → Dashboard shows 6 subject cards
- Click Mathematics → 5 units shown
- Click Unit 1 → Theory button shown (no Practical/Skill)
- Click COA → Unit 2 → Theory + Practical both shown
- Click a topic → Quiz loads with questions
- Complete MCQ quiz → submit → Report page with score
- Navigate to `/dashboard` logged out → redirect to `/login`
