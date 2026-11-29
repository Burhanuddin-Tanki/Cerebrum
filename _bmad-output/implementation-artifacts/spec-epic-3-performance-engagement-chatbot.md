---
title: 'Epic 3 — Performance, Engagement & Chatbot'
type: 'feature'
created: '2026-11-29'
status: 'in-review'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '6312081ecd4e3c2a95ad89711dc368b4f5c1f56b'
context:
  - _bmad-output/implementation-artifacts/spec-epic-2-navigation-quiz-engine-content.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After a quiz, students only see a score and answer review. There is no guidance on what to study next, no cross-subject view, nothing that rewards consistency, and no assistant.

**Approach:** Turn the report into a guided recommendation, add a cross-subject dashboard with a study plan, IST streaks, a 90-day heatmap and the 13 PRD achievements with an unlock overlay, and add the Cere chatbot with a server-enforced 10 messages/hour limit.

## Boundaries & Constraints

**Always:** thresholds weak <60, strong >80, skip = 90%+ across 2+ attempts; streak day boundary is IST midnight computed server-side; achievements require breadth where applicable (On a Roll = 5 distinct topics in 7 days); Cere context = current page, last 5 quizzes, syllabus map, never other students' data; rate-limit message is exactly "I need a short break — come back in a bit!"; all data via `/api/*`.

**Never:** no new Vercel functions beyond `api/chat.js` (Hobby 12-function cap); no client-computed streak values; no raw HTML rendering of LLM output.

</frozen-after-approval>

## Code Map

- `src/lib/time.js` — IST date/hour helpers and `computeStreak`, shared by API and UI
- `src/constants/achievements.js` — the 13 achievements (key, name, emoji, rule text)
- `src/lib/insights.js` — topic/unit/subject stats, focus/skip lists, study plan, report next-steps
- `api/_lib/achievements.js` — evaluates and persists newly earned achievements
- `api/_lib/generate.js` — generic Gemini→Groq text chain reused by chat
- `api/attempt.js` — POST stores `duration_seconds`; POST and PATCH return `newAchievements`
- `api/progress.js` — returns `{ attempts, streak, achievements }`
- `api/chat.js` — Cere: auth, rate limit via `cere_usage`, context, Gemini
- `src/components/StudentLayout.jsx` — layout route so Cere persists across student pages
- `src/components/CereWidget.jsx`, `AchievementOverlay.jsx`, `Heatmap.jsx`
- `src/pages/Dashboard.jsx`, `Report.jsx`, `Progress.jsx` (new), `Quiz.jsx`, `App.jsx`
- DB: `achievements` (unique student+key), `cere_usage` (one row per student) — RLS on, server-only

## Design Notes

- Streaks are derived from `quiz_attempts` timestamps rather than a `streaks` table, so they can never drift from history.
- "Complete a topic" = at least one attempt. Unit Commander / Subject Conqueror / Completionist count theory topics plus practical and skill tasks.
- Night Owl = submitted 23:00–03:59 IST. Speed Runner = under 3 minutes with at least 60% (prevents random-click farming).
- Perfectionist/Big Brain can unlock after self-marking, so PATCH also evaluates achievements.

## Implementation Notes

- Achievements are awarded on submit, on self-mark and on every progress load (covers attempts made before badges existed). The unlock overlay uses a per-browser "seen" list in localStorage and only replays badges earned in the last 24h, because a "new" flag on one response was lost whenever two requests raced (seen with React StrictMode).
- Streaks come from `quiz_attempts` timestamps (IST), so no `streaks` table was created.
- Quiz sends `durationSeconds` (time from questions loaded to submit) for Speed Runner.
- Cere replies in ~2s on gemini-3.1-flash-lite; site map with every page and quiz path is in the system prompt so links are exact. Off-topic requests are steered back. Usage row is incremented with a conditional update to avoid two parallel messages sharing the last slot.
- Cere only appears on signed-in pages (needs a student for context and rate limiting); it persists across navigation via a layout route, and the chat survives reloads in sessionStorage.
- Verified: streak/achievement unit checks (incl. IST midnight boundary, no On a Roll from repeating one topic), Cere answers + link navigation + 429 at message 11, Playwright walkthrough desktop + mobile. Fixed during verification: Cere send button inheriting the global submit style (crushed input, clipped panel).
- Not done: formal three-layer review.

## Review Triage Log

## Verification

- `npm run build` exits 0
- Playwright run: dashboard plan/streak/achievements, report next-steps + unlock overlay, progress heatmap day click, Cere answers with an internal link, rate limit at message 11
