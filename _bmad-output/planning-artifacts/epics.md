---
status: final
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-Cerebrum-2026-11-29/prd.md
---

# Cerebrum - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for Cerebrum, decomposing the requirements from the PRD into implementable stories. No Architecture or UX doc exists yet; tech stack decisions from the PRD addendum are used as the architecture source.

---

## Requirements Inventory

### Functional Requirements

FR-1: Student can register with email and password via Supabase Auth; on success redirected to dashboard; duplicate email shows inline error.
FR-2: Student can log in with email and password and log out from any page; failed login shows generic error; logout clears session and redirects to home.
FR-3: Admin can authenticate at `/admin` with a server-side env-var credential; admin session is separate from student sessions; no lockout in v1.
FR-4: Student can view all six Subjects as interactive cards on their dashboard, each showing subject name, unit count, and % topics attempted; cards animate on hover.
FR-5: Student can select a Unit within a Subject and choose Theory, Practical, or Skill; unavailable Quiz Types are hidden (not grayed out).
FR-6: Student can view all Topics within a selected Unit and Quiz Type with status indicators (not attempted / in progress / completed); completed Topics show last score and date; Topics listed in syllabus order.
FR-7: Home page reveals content progressively as the user scrolls (scroll-driven animation); animation is CSS/JS based and degrades gracefully on mobile.
FR-8: System generates questions for a Topic via Gemini API (server-side Vercel function) when that Topic has no questions in the Question Bank; min 20 questions per Theory Topic (≥15 MCQ + ≥5 Subjective); questions persisted to DB before being served; Groq fallback if Gemini fails; API key never exposed to client.
FR-9: System serves questions from the Question Bank for any Topic already generated; DB query <500ms; questions randomized per session server-side.
FR-10: Student can answer MCQ questions by selecting one option; can change answer before submission; no answer shown until full quiz submitted.
FR-11: Student can answer Subjective questions by typing free-text; writes answer first; model answer revealed only after submission; student self-marks as "Got it" / "Needs work".
FR-12: Student can submit a completed quiz and receive an immediate score; MCQ auto-scored; subjective score from self-assessment; correct answers and explanations shown; attempt saved to history.
FR-13: System generates and displays a Performance Report immediately after quiz submission; contains overall score, MCQ breakdown, subjective summary, strong Topics (>80%), weak Topics (<60%), and "What to do next" recommendations; report saved to history.
FR-14: Student can view a cross-subject performance dashboard showing per-Subject progress (% topics attempted, avg score), color-coded weak/strong Units, "Skip" recommendation (90%+ across 2+ attempts), and "Focus" recommendation (<60%).
FR-15: Dashboard surfaces a plain-language study plan: heuristic hours per weak area, skippable Topics; updated after every quiz submission.
FR-16: System awards 13 fun-named Achievements based on milestones (First Spark, On a Roll, Big Brain, Unit Commander, Subject Conqueror, Streak Starter, Week Warrior, Fortnight Fighter, Night Owl, Speed Runner, Comeback Kid, Perfectionist, The Completionist); animated overlay on unlock; all earned achievements visible on dashboard.
FR-17: System tracks and displays Student's consecutive-day quiz Streak resetting at midnight IST; current streak and longest streak both displayed; streak resets on missed day.
FR-18: Student can view a 90-day quiz activity heatmap calendar; color intensity based on quiz count per day; clicking a day shows quizzes taken that day.
FR-19: Cere chatbot widget (floating bottom-right button) is accessible from any page; Gemini-powered; passes current page, last 5 quizzes, and subject/unit context; cannot access other students' data.
FR-20: Cere can guide student to any section of the site with direct links and suggest next quiz based on performance.
FR-21: System limits Cere to 10 messages per student per hour; friendly message shown when limit reached.
FR-22: Admin can create, read, update, and delete Questions in the Question Bank filtered by Subject / Unit / Quiz Type / Topic; inline editing; delete with confirmation; bulk-delete by Topic.
FR-23: Admin can search Student records by email or name and view quiz history (read-only).
FR-24: Admin can trigger question generation for any Topic from the Admin Panel (pre-seed before launch); shows generation status (pending / done / failed).

### NonFunctional Requirements

NFR-1: Fully hosted on Vercel free tier (frontend + serverless functions) — zero cost.
NFR-2: Database and auth on Supabase free tier — zero cost.
NFR-3: LLM calls use Google Gemini free tier (primary) and Groq free tier (fallback) — zero cost.
NFR-4: LLM API keys stored as Vercel environment variables — never exposed to the client bundle.
NFR-5: Question Bank DB query returns in <500ms under expected student load on Supabase free tier.
NFR-6: Responsive design — works on mobile (phone) and desktop; no native app.
NFR-7: Scroll-driven animations and hover effects must degrade gracefully (not block content) on slow devices or when JS is delayed.
NFR-8: Streak calculation uses IST (Asia/Kolkata) timezone for day boundaries.
NFR-9: Cere chatbot rate-limited to 10 messages per student per hour to prevent Gemini quota exhaustion.
NFR-10: Admin Panel at `/admin` — functional UI only; no design system requirements.
NFR-11: No auto-grading of subjective questions in v1 — student self-assesses.
NFR-12: Generated questions follow 40% Easy / 40% Medium / 20% Hard difficulty distribution per Topic.

### Additional Requirements

- **Stack:** React + Vite frontend; Vercel Serverless Functions at `/api/*` for all backend logic; Supabase Postgres + Supabase Auth for data and sessions.
- **Question generation API route:** `/api/quiz?subject=&unit=&type=&topic=` — checks DB first, calls Gemini if needed, upserts to DB, returns question array.
- **Gemini prompt contract:** Must include subject name, unit name, topic name, quiz type, difficulty distribution (40/40/20), and output format (JSON array of question objects with fields: id, type, question, options[], correct_answer, explanation, difficulty).
- **Groq fallback:** Same prompt contract as Gemini; called only when Gemini returns error or timeout.
- **Admin auth:** Single env-var credential (`ADMIN_PASSWORD`) checked in a Vercel serverless function; session managed via a short-lived JWT or cookie.
- **No Architecture doc** produced yet — above decisions sourced from PRD Addendum.
- **No UX doc** produced yet — visual references are Dribbble shot (25777665) and neal.fun.

### UX Design Requirements

UX-DR1: Scroll-driven home page reveal animation — as user scrolls, page "opens" to reveal subject cards (CSS scroll-driven animation or JS IntersectionObserver).
UX-DR2: Hover effects on all subject/unit/topic cards — scale, shadow, or color shift; must feel fun not enterprise.
UX-DR3: Animated achievement unlock overlay — full-screen or modal overlay animation when an achievement is earned.
UX-DR4: No "technical" color palette — avoid grays and enterprise blues; use vibrant, fun colors throughout.
UX-DR5: Mobile-responsive layout at all breakpoints — 16px side gutter minimum; no horizontal scroll.
UX-DR6: Cere chatbot widget — floating bottom-right button with chat drawer; must not obscure quiz content.
UX-DR7: 90-day heatmap calendar — GitHub-style grid; color intensity mapped to quiz count.
UX-DR8: Performance Report visual design — color-coded strong/weak topics (green/red); clear hierarchy of score → breakdown → recommendations.
UX-DR9: Subject progress cards — progress indicator (% completion) visible at a glance on each subject card.
UX-DR10: Quiz screen — clean, distraction-free; question number indicator; no answer reveal until submission.

### FR Coverage Map

FR-1:  Epic 1 — Student sign-up
FR-2:  Epic 1 — Student login/logout
FR-3:  Epic 1 — Admin login
FR-4:  Epic 2 — Subject dashboard cards
FR-5:  Epic 2 — Unit and Quiz Type navigation
FR-6:  Epic 2 — Topic listing with status
FR-7:  Epic 2 — Scroll-driven home page animation
FR-8:  Epic 2 — On-demand question generation
FR-9:  Epic 2 — Question Bank cache-first serving
FR-10: Epic 2 — MCQ quiz interaction
FR-11: Epic 2 — Subjective quiz interaction
FR-12: Epic 2 — Quiz submission and scoring
FR-13: Epic 3 — Post-quiz Performance Report
FR-14: Epic 3 — Cross-subject performance dashboard
FR-15: Epic 3 — Study efficiency guide
FR-16: Epic 3 — Achievement system
FR-17: Epic 3 — Daily streak tracking
FR-18: Epic 3 — Quiz activity calendar
FR-19: Epic 3 — Cere chatbot widget
FR-20: Epic 3 — Cere navigation assistance
FR-21: Epic 3 — Cere rate limiting
FR-22: Epic 4 — Question CRUD
FR-23: Epic 4 — Student record search
FR-24: Epic 4 — Question Bank seeding trigger

---

## Epic List

### Epic 1: Foundation, Auth & Deployment
Students and admin can access a live Cerebrum site with working authentication. Establishes the React + Vite + Supabase + Vercel scaffold, routing, and all auth flows (student sign-up/login/logout + admin login at `/admin`). Every subsequent epic builds on this working deployed base.
**FRs covered:** FR-1, FR-2, FR-3
**NFRs:** NFR-1, NFR-2, NFR-4

### Epic 2: Navigation, Quiz Engine & Content
Students can browse all 6 subjects, navigate to any topic, and take a full quiz. Covers the animated home page, subject/unit/topic navigation, on-demand Gemini question generation (with DB caching), MCQ + Subjective interaction, submission, and scoring. This is the core product loop.
**FRs covered:** FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12
**NFRs:** NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-11, NFR-12
**UX:** UX-DR1, UX-DR2, UX-DR4, UX-DR5, UX-DR9, UX-DR10

### Epic 3: Performance, Engagement & Chatbot
Students get a full performance report after every quiz, see aggregated progress on their dashboard, earn achievements, track streaks, view the activity calendar, and chat with Cere. This is everything that makes Cerebrum smart and sticky.
**FRs covered:** FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21
**NFRs:** NFR-8, NFR-9
**UX:** UX-DR3, UX-DR6, UX-DR7, UX-DR8

### Epic 4: Admin Panel
Admin can log in at `/admin`, do full CRUD on the Question Bank, search student records, and pre-seed questions for any topic before launch.
**FRs covered:** FR-22, FR-23, FR-24
**NFRs:** NFR-10

---

## Epic 1: Foundation, Auth & Deployment

Students and admin can access a live Cerebrum site on Vercel with working authentication. Establishes the React + Vite + Supabase + Vercel scaffold and all auth flows.

### Story 1.1: Project Scaffold & Live Deployment

As a developer,
I want a React + Vite project wired to Supabase and deployed on Vercel,
So that every subsequent story ships to a live URL from day one.

**Acceptance Criteria:**

**Given** a new Vite + React project with Supabase JS client and Vercel config
**When** code is pushed to main
**Then** the site is live on a Vercel URL with environment variables (SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY, ADMIN_PASSWORD) set in Vercel
**And** a `/api/health` Vercel serverless function returns `{ ok: true }` confirming the backend is reachable

---

### Story 1.2: Student Sign-Up, Login & Logout

As a student,
I want to register and log in with my email and password,
So that my quiz history and progress are saved to my account.

**Acceptance Criteria:**

**Given** the sign-up page
**When** a student submits a valid email and password
**Then** a Supabase Auth account is created and the student is redirected to their dashboard
**And** submitting a duplicate email shows "An account with this email already exists"

**Given** the login page
**When** a student submits correct credentials
**Then** they are redirected to their dashboard with an active session
**And** incorrect credentials show "Incorrect email or password" (no field-level hint)

**Given** any authenticated page
**When** the student clicks logout
**Then** the session is cleared and they are redirected to the home page

---

### Story 1.3: Admin Login at /admin

As an admin,
I want to log in at `/admin` with a password stored in a server-side environment variable,
So that I can access the Admin Panel without a student account.

**Acceptance Criteria:**

**Given** the `/admin` login page
**When** the correct ADMIN_PASSWORD is submitted (checked in a Vercel function)
**Then** a short-lived session cookie is set and the Admin Panel is shown
**And** an incorrect password shows "Access denied" with no lockout

**Given** an unauthenticated request to any `/admin/*` route
**When** the user tries to access it directly
**Then** they are redirected to the `/admin` login page

---

## Epic 2: Navigation, Quiz Engine & Content

Students can browse all 6 subjects, navigate to any topic, and take a full quiz with on-demand question generation backed by a persistent Question Bank.

### Story 2.1: Animated Home Page & Subject Dashboard

As a student,
I want an animated home page that reveals the subject grid as I scroll,
So that the site feels fun and I can immediately pick a subject to study.

**Acceptance Criteria:**

**Given** the home page
**When** the student scrolls down
**Then** a scroll-driven animation reveals the six subject cards (CSS scroll-driven or IntersectionObserver)
**And** each card shows subject name and % topics attempted (0% for new students); cards scale/shadow on hover
**And** the layout is responsive with a 16px side gutter and no horizontal scroll on mobile

---

### Story 2.2: Unit, Quiz Type & Topic Navigation

As a student,
I want to drill from a subject into a unit, pick Theory/Practical/Skill, and see all topics with my attempt status,
So that I know exactly where I am in the syllabus and what to tackle next.

**Acceptance Criteria:**

**Given** a subject card is clicked
**When** the subject detail page loads
**Then** 5 unit tabs/cards are shown; clicking a unit shows available Quiz Types (Theory / Practical / Skill)
**And** Quiz Types with no content for that subject (AIE Practical/Skill) are hidden — not grayed out

**Given** a Quiz Type is selected
**When** the topic list loads
**Then** topics are listed in syllabus order with status badges: Not Attempted / Completed (with last score + date)

---

### Story 2.3: Quiz Engine — Question Generation & Serving

As a student,
I want to open a topic and immediately get questions to answer,
So that I can start practising without any setup.

**Acceptance Criteria:**

**Given** a student selects a topic
**When** the `/api/quiz` serverless function is called
**Then** it checks Supabase for existing questions on that subject/unit/type/topic key
**And** if ≥20 questions exist (Theory) or ≥task count (Practical/Skill), returns them shuffled — no LLM call
**And** if below threshold, calls Gemini with a structured prompt (40% Easy / 40% Medium / 20% Hard, JSON output), upserts all questions to Supabase, then returns them
**And** if Gemini fails, Groq is tried as fallback; if both fail, the student sees a friendly retry prompt
**And** the API key is never sent to the client

---

### Story 2.4: MCQ + Subjective Quiz Taking & Submission

As a student,
I want to answer MCQ and subjective questions and submit the quiz to get my score,
So that I know how I performed on the topic.

**Acceptance Criteria:**

**Given** questions are loaded on the quiz screen
**When** the student answers MCQs
**Then** only one option is selectable per question; answer can be changed before submission; no correct answer is shown until submission

**Given** subjective questions are shown
**When** the student types their answer
**Then** the text area has no word limit; the model answer is hidden until after submission

**Given** the student submits the quiz
**When** submission is processed
**Then** MCQ score = (correct / total MCQ) × 100; subjective questions show model answer for self-marking ("Got it" / "Needs work"); the attempt (answers, score, timestamp) is saved to Supabase; the student is taken to the Performance Report

---

## Epic 3: Performance, Engagement & Chatbot

Students get a full performance report after every quiz, see aggregated progress on their dashboard, earn achievements, track streaks, view the activity calendar, and can chat with Cere.

### Story 3.1: Post-Quiz Performance Report

As a student,
I want to see a detailed performance report immediately after submitting a quiz,
So that I know exactly what I got right, what I got wrong, and what to do next.

**Acceptance Criteria:**

**Given** a quiz is submitted
**When** the Performance Report page loads
**Then** it shows: overall score, MCQ breakdown, subjective self-assessment summary, strong topics (>80%), weak topics (<60%), and a "What to do next" recommendation (retake weak / move on if strong)
**And** the report is color-coded (green = strong, red = weak) with no jargon
**And** the report is saved and accessible from the student's quiz history

---

### Story 3.2: Performance Dashboard, Study Plan & Achievements

As a student,
I want my dashboard to show my progress across all subjects, a study plan, streaks, achievement badges, and an activity calendar,
So that I stay motivated and always know what to focus on next.

**Acceptance Criteria:**

**Given** the student dashboard
**When** it loads
**Then** per-subject progress cards show % topics attempted and avg score; weak units are red, strong units are green
**And** a "Focus" list shows topics below 60%; a "Skip" list shows topics with 90%+ across 2+ attempts
**And** a heuristic study plan in plain language is shown (e.g., "Spend ~2 hrs on SE Unit 3")

**Given** quiz activity exists
**When** the dashboard loads
**Then** current streak and longest streak (IST midnight reset) are displayed
**And** a 90-day GitHub-style heatmap shows quiz count per day; clicking a day lists quizzes taken
**And** all earned achievements are shown as fun-named badges; unlocking a new achievement triggers an animated overlay

**Given** an achievement milestone is reached (e.g., first quiz, 7-day streak, 100% score)
**When** the quiz is submitted or the page loads
**Then** the matching achievement(s) are awarded immediately and the animated overlay fires
**And** achievements cannot be farmed by repeating the same quiz (breadth required where applicable)

---

### Story 3.3: Cere AI Chatbot Widget

As a student,
I want a floating Cere chatbot widget available on every page,
So that I can get navigation help and study suggestions without leaving the page I'm on.

**Acceptance Criteria:**

**Given** any page on the site
**When** the student clicks the Cere button (bottom-right floating)
**Then** a chat drawer opens; Cere responds in plain, friendly language
**And** the Gemini prompt includes current page, last 5 quiz results, and subject/unit context; no other student's data is passed

**Given** Cere is asked a navigation question (e.g., "Where are COA Unit 3 practicals?")
**When** Cere responds
**Then** it provides a direct link to the correct page and can suggest the next quiz based on performance

**Given** a student has sent 10 Cere messages in the current hour
**When** they try to send message 11
**Then** Cere shows "I need a short break — come back in a bit!" and blocks further API calls until the hour resets

---

## Epic 4: Admin Panel

Admin can manage the Question Bank, search student records, and pre-seed questions for any topic before launch.

### Story 4.1: Question Bank CRUD & Topic Pre-Seeding

As an admin,
I want to create, edit, delete, and bulk-manage questions in the Question Bank and trigger question generation for any topic,
So that I can control content quality and populate the bank before students arrive.

**Acceptance Criteria:**

**Given** the Admin Panel at `/admin`
**When** the admin selects Subject / Unit / Quiz Type / Topic
**Then** all existing questions for that filter are listed with inline edit controls
**And** admin can edit question text, options, correct answer, explanation; delete with a confirmation prompt; bulk-delete all questions for a topic

**Given** a topic has no questions yet
**When** the admin clicks "Generate questions" for that topic
**Then** the same `/api/quiz` generation flow is triggered server-side; status shows pending → done / failed
**And** on success the questions appear in the list immediately

---

### Story 4.2: Student Record Search

As an admin,
I want to search student records by email or name and view their quiz history,
So that I can review usage and performance data for the project submission.

**Acceptance Criteria:**

**Given** the Admin Panel student search
**When** the admin searches by email or name
**Then** matching student records are listed; clicking one shows their quiz history (subject, topic, score, date) in read-only view
**And** no student data can be edited from the Admin Panel

