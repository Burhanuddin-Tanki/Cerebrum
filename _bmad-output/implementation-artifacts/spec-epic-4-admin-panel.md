---
title: 'Epic 4 — Admin Panel'
type: 'feature'
created: '2026-11-29'
status: 'in-review'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '77c50534c0ff546968362d4b29f23c3b5715884c'
context:
  - _bmad-output/implementation-artifacts/spec-epic-2-navigation-quiz-engine-content.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The admin can log in at `/admin` but cannot see or control the Question Bank, pre-populate topics before launch, or look up students.

**Approach:** A functional admin panel with two tabs: Question bank (filter Subject/Unit/Quiz type/Topic, inline add/edit/delete with confirmation, bulk delete by topic, per-topic and "all missing" generation with pending/done/failed status) and Students (search by email or name, read-only quiz history).

## Boundaries & Constraints

**Always:** every `/api/admin/*` route checks the admin JWT cookie; questions created or edited by the admin must pass the same canonical-shape validation as LLM output; seeding reuses the exact top-up logic students trigger; student data is read-only.

**Never:** no editing or deleting student accounts or attempts; no new Vercel functions beyond `admin/questions`, `admin/seed`, `admin/students` (Hobby 12-function cap: now 10).

</frozen-after-approval>

## Code Map

- `api/_lib/admin.js` — `isAdmin(req)` cookie/JWT check shared by all admin routes
- `api/_lib/questionBank.js` — `fillTopic` (moved out of `api/quiz.js`), `topicFilter`
- `api/admin/questions.js` — GET unit counts or topic questions; POST create; PATCH update; DELETE one or a whole topic
- `api/admin/seed.js` — POST generate a topic up to its target
- `api/admin/students.js` — GET search (Supabase auth admin API + attempt stats) or one student's history
- `api/admin/login.js` — DELETE clears the cookie (logout)
- `src/pages/AdminPanel.jsx`, `src/components/admin/QuestionBank.jsx`, `QuestionEditor.jsx`, `StudentSearch.jsx`
- `src/pages/SignUp.jsx` — new Full name field stored as `user_metadata.full_name`

## Implementation Notes

- Sign-up had no name, so "search by name" was impossible; added a Full name field. Existing accounts show "—" and are found by email.
- "Generate all missing" runs topics one at a time from the browser so each request stays inside the function time limit; it can be stopped after the current topic.
- Fixed during verification: stale unit-count responses overwrote newer ones when filters changed quickly (topic showed 0/20 while holding 20).
- Verified: API test (auth, validation, duplicate 409, edit, delete, bulk delete, seed 20/20 in ~9s, re-seed without LLM, search, history, read-only) and Playwright walkthrough of the whole panel incl. logout.
- Not done: formal three-layer review.

## Review Triage Log
