---
title: Cerebrum — Smart Quiz & Performance Analyzer
status: final
created: 2026-11-29
updated: 2026-11-29
finalized: 2026-11-29
---

# PRD: Cerebrum — Smart Quiz & Performance Analyzer

## 0. Document Purpose

This PRD is for the solo developer (Hozefa) building Cerebrum as a college project. It defines what to build, why, and what done looks like — structured so it can flow directly into epics, stories, and a build prompt. The Glossary anchors all vocabulary used in features and requirements. Assumptions are tagged inline and indexed in §9. Technical mechanism decisions (DB schema, API shape, component structure) live in the addendum, not here.

---

## 1. Vision

Cerebrum is a smart quiz website built for first-semester B.Tech. CS/IT students at the builder's university. It covers six subjects — Applied Mathematics, Web Technology, Computer Organization and Architecture (COA), Programming using C and C++ (CCP), Software Engineering (SE), and AI Engineering — each divided into five units following the university's Theory, Practical, and Skill format.

The core loop is simple: a student picks a topic, takes a quiz, and immediately gets a performance analysis that tells them exactly what they know, what they don't, and what to do next. Questions are generated on-demand by a free LLM (Google Gemini) when a topic is first accessed, then stored permanently in the database so every subsequent student gets instant, consistent questions. Over time the question bank grows complete — without any manual content work from the builder.

What makes Cerebrum more than a quiz app is the analysis layer. After every quiz, students see a detailed report: strong topics, weak topics, what to revisit, and what they can safely skip for efficient studying. An achievement system rewards consistency. A calendar streak tracker motivates daily engagement. A named AI chatbot helps navigate and answers questions in context. Cerebrum's goal is not just testing — it is guiding students toward studying smarter, not harder.

---

## 2. Target User

### 2.1 Jobs To Be Done

- **Functional:** Know which topics I've mastered and which need more time before the exam.
- **Functional:** Practice Theory, Practical, and Skill questions for every unit of every subject in one place.
- **Functional:** Get a question-level breakdown of where I went wrong, not just a score.
- **Emotional:** Feel motivated to study when the app shows me my streaks, achievements, and progress.
- **Emotional:** Feel confident going into an exam because I have a clear picture of my preparation.
- **Social:** See my own progress history and feel a sense of growth over the semester.
- **Contextual:** Access study help quickly on a phone or laptop, any time, without installing an app.

### 2.2 Non-Users (v1)

- Students from other semesters or programs (content is strictly Sem 1 BTC CS/IT).
- Faculty or professors (no faculty-facing dashboards or question-moderation workflows in v1).
- Peers comparing scores with each other (no leaderboards or social comparison in v1).

### 2.3 Key User Journeys

- **UJ-1. Aryan takes his first quiz on a topic he hasn't touched yet.**
  - **Persona + context:** Aryan, Sem 1 CS student, two weeks before internals, hasn't studied Unit 1 of Web Technology yet.
  - **Entry state:** Not logged in. Lands on the Cerebrum home page.
  - **Path:** Signs up with email → sees subject dashboard → picks Web Technology → picks Unit 1 → picks a Theory topic → quiz loads (Gemini generates questions on first access, stored to DB) → answers 20 MCQ + subjective questions → submits.
  - **Climax:** Performance report appears — score, strong areas, weak areas, recommended next steps.
  - **Resolution:** Aryan sees two weak topics highlighted. The report tells him to redo those two before moving to Unit 2. He bookmarks the report page.
  - **Edge case:** Gemini API is slow or fails → user sees a friendly loading state; if generation fails, an error message prompts retry.

- **UJ-2. Priya checks her progress before the semester exam.**
  - **Persona + context:** Priya, two days before finals, has taken quizzes across multiple subjects over the past month.
  - **Entry state:** Logged in, lands on her dashboard.
  - **Path:** Opens performance dashboard → sees subject-wise breakdown → notices SE Unit 3 is red (weak) → opens that unit's quiz history → sees which questions she got wrong → taps "Retake weak topics."
  - **Climax:** The recommended study plan on her dashboard tells her: "Focus 2 hours on SE Unit 3 and COA Unit 2. You can skip AM Unit 1 — you've scored 90%+ across 3 attempts."
  - **Resolution:** She follows the plan, retakes the weak quizzes, and her performance indicator turns green.

- **UJ-3. Admin (Hozefa) adds the COA practical tasks to the system.**
  - **Persona + context:** Hozefa, the builder/admin, wants to add or edit quiz content after deployment.
  - **Entry state:** Navigates to `/admin` URL, logs in with admin credentials.
  - **Path:** Admin panel opens → selects COA → selects Unit 2 → selects Practical → sees existing questions list → adds / edits / deletes questions manually.
  - **Climax:** Changes are reflected immediately in the live quiz.
  - **Resolution:** Admin logs out. Students taking the quiz next get the updated content.

---

## 3. Glossary

- **Subject** — One of the six Sem 1 BTC CS/IT courses: Applied Mathematics (AM), Web Technology (WT), Computer Organization and Architecture (COA), Programming using C and C++ (CCP), Software Engineering (SE), AI Engineering (AIE).
- **Unit** — One of five curriculum divisions within a Subject. Each Subject has exactly 5 Units.
- **Quiz Type** — The category of a Quiz within a Unit: Theory, Practical, or Skill. COA and AIE have no university-assigned Practical/Skill tasks; their Practical/Skill content is either omitted or AI-assigned [ASSUMPTION: COA practicals are confirmed per brief; AIE practicals are omitted in v1 pending confirmation].
- **Topic** — A specific syllabus item within a Unit and Quiz Type (e.g., "HTML Forms" in WT Unit 2 Theory).
- **Quiz** — A set of Questions for a specific Topic, generated on-demand by the LLM if not already in the DB.
- **Question** — A single item in a Quiz; either MCQ (with four options and one correct answer) or Subjective (open-ended, self-assessed).
- **Question Bank** — The persistent database of all Questions ever generated, indexed by Subject + Unit + Quiz Type + Topic.
- **Performance Report** — The post-quiz analysis shown to the Student: score, strong Topics, weak Topics, skip recommendations, and next-step guidance.
- **Student** — An authenticated user who takes Quizzes and receives Performance Reports.
- **Admin** — The single privileged user (the builder) who can perform CRUD operations on Questions and view all Student records via the Admin Panel.
- **Achievement** — A badge or milestone awarded to a Student based on quiz count, streaks, or performance thresholds.
- **Streak** — A consecutive-day count of quiz-taking activity, tracked per Student and displayed on the Calendar.
- **Calendar** — A heatmap-style view showing a Student's quiz activity history day by day.
- **Chatbot** — The in-app AI assistant (named "Cere") that answers navigation and study questions in context.
- **Admin Panel** — The password-protected interface at `/admin` for CRUD operations on the Question Bank and Student record lookup.

---

## 4. Features

### 4.1 Authentication

**Description:** Students sign up and log in with email and password. Auth is handled by Supabase Auth (free tier). No OAuth in v1 [ASSUMPTION]. The Admin Panel uses a separate hardcoded admin credential checked server-side, not a student account. Session persists across browser tabs via Supabase session tokens.

**Functional Requirements:**

#### FR-1: Student sign-up
Student can register with email and password. Realizes UJ-1.
**Consequences:**
- Account is created in Supabase Auth; student is redirected to their dashboard on success.
- Duplicate email shows an inline error "An account with this email already exists."

#### FR-2: Student login / logout
Student can log in with email and password and log out from any page. Realizes UJ-1, UJ-2.
**Consequences:**
- Successful login redirects to the student dashboard.
- Failed login shows "Incorrect email or password" without revealing which field is wrong.
- Logout clears session and redirects to the home page.

#### FR-3: Admin login
Admin can authenticate at `/admin` with a credential stored as a server-side environment variable. Realizes UJ-3.
**Consequences:**
- Correct credential grants access to the Admin Panel.
- Incorrect credential shows "Access denied." No lockout in v1 [ASSUMPTION: low-risk for a college project].
- Admin session is separate from student sessions.

---

### 4.2 Subject & Quiz Navigation

**Description:** The home page and subject dashboard let students browse all six Subjects, then drill down: Subject → Unit → Quiz Type (Theory / Practical / Skill) → Topic → Quiz. The navigation is visual and fun — large cards, hover animations, scroll-reveal effects. The home page uses a scroll-driven animation where the page "opens" as the user scrolls down, revealing the subject grid. Subjects with no Practical/Skill content (AIE) show only Theory topics in v1.

**Functional Requirements:**

#### FR-4: Subject dashboard
Student can view all six Subjects as interactive cards on their dashboard. Realizes UJ-1.
**Consequences:**
- Each card shows Subject name, unit count, and a progress indicator (% topics attempted).
- Cards animate on hover.

#### FR-5: Unit and Quiz Type navigation
Student can select a Unit within a Subject and then choose Theory, Practical, or Skill. Realizes UJ-1.
**Consequences:**
- Units are displayed as numbered tabs or cards (1–5).
- Quiz Types unavailable for a Subject (e.g., AIE has no Practical/Skill in v1) are hidden, not grayed out.

#### FR-6: Topic listing
Student can view all Topics within a selected Unit and Quiz Type, with a status indicator per Topic (not attempted / in progress / completed). Realizes UJ-1, UJ-2.
**Consequences:**
- Topics are listed in syllabus order.
- Completed Topics show last score and date.

#### FR-7: Scroll-driven home page animation
The home page reveals content progressively as the user scrolls. No functional consequences — pure UX. Realizes the fun/interactive visual standard.
**Consequences:**
- Animation is CSS/JS based; does not block content access if JS is slow.
- Mobile-safe: animation degrades gracefully on small screens.

---

### 4.3 Quiz Engine

**Description:** The core of Cerebrum. When a student selects a Topic, the system checks the Question Bank. If questions exist, they are served immediately. If not, a Vercel serverless function calls the Gemini API, generates the required questions, saves them to the Question Bank, and serves them to the student. Theory Quizzes have at least 20 questions per Topic (mix of MCQ and Subjective). Practical and Skill quizzes match the confirmed task headings from the brief. Questions are served in randomized order per session to prevent memorization.

**Functional Requirements:**

#### FR-8: On-demand question generation
System generates questions for a Topic via Gemini API when that Topic has no questions in the Question Bank. Realizes UJ-1.
**Consequences:**
- Minimum 20 questions generated per Theory Topic (at least 15 MCQ + 5 Subjective) [ASSUMPTION: ratio; confirm with builder].
- Practical and Skill quizzes generate questions matching confirmed task headings exactly.
- Generated questions are persisted to the Question Bank before being served.
- If Gemini fails, Groq is tried as fallback; if both fail, student sees a retry prompt.
- Generation is triggered server-side (Vercel function); API key is never exposed to the client.

#### FR-9: Question Bank cache-first serving
System serves questions from the Question Bank for any Topic that has been generated before. Realizes UJ-1, UJ-2.
**Consequences:**
- DB query returns questions in <500ms on Supabase free tier [ASSUMPTION].
- Questions are randomized per session (server-side shuffle).

#### FR-10: MCQ quiz interaction
Student can answer MCQ questions by selecting one option. Realizes UJ-1.
**Consequences:**
- One option selectable per question.
- Student can change answer before submitting.
- No answer shown until full quiz is submitted.

#### FR-11: Subjective quiz interaction
Student can answer Subjective questions by typing a free-text response. Realizes UJ-1.
**Consequences:**
- Text area with no word limit.
- Student writes their answer first; model answer is revealed only after submission, so the student can self-assess without anchoring bias.
- Student self-marks subjective questions as "Got it" / "Needs work" on the results screen.

#### FR-12: Quiz submission and scoring
Student can submit a completed quiz and receive an immediate score. Realizes UJ-1.
**Consequences:**
- MCQ score is calculated automatically (correct / total MCQ questions × 100).
- Subjective score contribution is based on student self-assessment.
- Score, correct answers, and explanations are shown immediately on submission.
- Quiz attempt is saved to the Student's history.

---

### 4.4 Performance Report & Analysis

**Description:** After every quiz submission, Cerebrum generates a Performance Report. This is the differentiating feature. The report is not just a score — it is a guided study recommendation. It shows what the student knows, what they don't, what to redo, and what to skip. For students who have taken multiple quizzes, a cross-topic analysis appears on the dashboard. The report uses color, icons, and plain language — no jargon.

**Functional Requirements:**

#### FR-13: Post-quiz Performance Report
System generates and displays a Performance Report immediately after quiz submission. Realizes UJ-1, UJ-2.
**Consequences:**
- Report contains: overall score, MCQ breakdown, subjective self-assessment summary, list of strong Topics, list of weak Topics, and a "What to do next" recommendation.
- Weak Topics are defined as those where the student scored below 60% [ASSUMPTION].
- Strong Topics are those above 80% [ASSUMPTION].
- "What to do next" recommends: retake weak Topics, review wrong answers, move to next Topic if strong.
- Report is saved and accessible from quiz history.

#### FR-14: Cross-subject performance dashboard
Student can view an aggregated performance view across all Subjects and Units. Realizes UJ-2.
**Consequences:**
- Dashboard shows per-Subject progress (% Topics attempted, average score).
- Weak and strong Units are visually highlighted (color-coded).
- "Skip" recommendation surfaces Topics where the student has scored 90%+ across 2+ attempts [ASSUMPTION].
- "Focus" recommendation surfaces Topics attempted but below 60%.

#### FR-15: Study efficiency guide
Dashboard surfaces a plain-language study plan based on quiz history. Realizes UJ-2.
**Consequences:**
- Tells the student how many hours to allocate per weak area [ASSUMPTION: heuristic, not personalized scheduling].
- Surfaces skippable Topics explicitly to reduce anxiety.
- Updated after every quiz submission.

---

### 4.5 Achievements & Streaks

**Description:** To motivate students, Cerebrum awards Achievements for milestones and tracks a daily quiz Streak. The achievement section is visible on the student dashboard. Achievements are fun-named badges (not generic trophies). The Calendar shows quiz activity over the past 90 days as a GitHub-style heatmap.

**Functional Requirements:**

#### FR-16: Achievement system
System awards Achievements to Students based on defined milestones. Realizes UJ-2.
**Consequences:**
- Achievement roster (fun-named):
  - **"First Spark"** — Take your very first quiz
  - **"On a Roll"** — Complete 5 quizzes in a single week
  - **"Big Brain"** — Score 90%+ on any quiz
  - **"Unit Commander"** — Complete all Topics in any Unit
  - **"Subject Conqueror"** — Complete all Topics in an entire Subject
  - **"Streak Starter"** — Maintain a 3-day streak
  - **"Week Warrior"** — Maintain a 7-day streak
  - **"Fortnight Fighter"** — Maintain a 14-day streak
  - **"Night Owl"** — Submit a quiz after 11 PM
  - **"Speed Runner"** — Complete a quiz in under 3 minutes
  - **"Comeback Kid"** — Retake a failed Topic and score 80%+
  - **"Perfectionist"** — Score 100% on any quiz
  - **"The Completionist"** — Complete all Topics across all 6 Subjects
- Achievement notification appears as an animated overlay immediately when earned.
- All earned Achievements visible on the student dashboard.

#### FR-17: Daily streak tracking
System tracks and displays a Student's consecutive days of quiz activity. Realizes UJ-2.
**Consequences:**
- Streak increments when at least one quiz is submitted in a calendar day (IST — Asia/Kolkata).
- Streak resets to 0 if a day is missed.
- Current streak and longest streak both displayed.

#### FR-18: Quiz activity calendar
Student can view a 90-day heatmap of their quiz activity. Realizes UJ-2.
**Consequences:**
- Each day shows a color intensity based on number of quizzes taken (0 = empty, 1 = light, 3+ = dark).
- Clicking a day shows the quizzes taken that day.

---

### 4.6 AI Chatbot ("Cere")

**Description:** A named AI chatbot called "Cere" appears as a persistent widget in the bottom-right corner of every page. Cere helps students navigate the site and answers study questions in the context of their quiz performance. Cere uses the Gemini API (same free tier, same serverless function pattern). Cere is not a general-purpose chatbot — responses are scoped to Cerebrum navigation and the student's subject content.

**Functional Requirements:**

#### FR-19: Cere chatbot widget
Student can open Cere from any page and ask questions. Realizes UJ-1, UJ-2.
**Consequences:**
- Widget is a floating button (bottom-right); opens a chat drawer.
- Cere responds in plain, friendly language.
- Context passed to Gemini includes: current page, student's recent quiz history (last 5 quizzes), and subject/unit context.
- Cere cannot access other students' data.

#### FR-20: Cere navigation assistance
Cere can guide the student to any section of the site. Realizes UJ-1.
**Consequences:**
- Cere answers questions like "Where do I find COA Unit 3 practicals?" with a direct link.
- Cere can suggest what quiz to take next based on performance.

#### FR-21: Cere rate limiting
System limits Cere API calls to prevent quota exhaustion. Realizes UJ-1.
**Consequences:**
- Maximum 10 Cere messages per student per hour [ASSUMPTION].
- When limit is reached, Cere shows "I need a short break — come back in a bit!"

---

### 4.7 Admin Panel

**Description:** The Admin Panel is accessible only at `/admin` with a password. It gives the builder full CRUD control over the Question Bank and read access to Student records. It is functional, not beautiful — a simple data table interface is sufficient. No design system requirements apply here.

**Functional Requirements:**

#### FR-22: Question CRUD
Admin can create, read, update, and delete Questions in the Question Bank. Realizes UJ-3.
**Consequences:**
- Filter by Subject / Unit / Quiz Type / Topic.
- Edit question text, options, correct answer, and explanation inline.
- Delete with a confirmation prompt.
- Bulk-delete by Topic.

#### FR-23: Student record search
Admin can search and view Student quiz history and performance data. Realizes UJ-3.
**Consequences:**
- Search by email or name.
- View list of quizzes taken, scores, and dates.
- No ability to edit Student data (read-only).

#### FR-24: Question Bank seeding trigger
Admin can trigger question generation for any Topic from the Admin Panel without a student needing to visit it first. Realizes UJ-3.
**Consequences:**
- "Generate questions" button per Topic.
- Shows generation status (pending / done / failed).
- Allows admin to pre-populate the Question Bank before launch.

---

## 5. Non-Goals (Explicit)

- No multiplayer or leaderboard features in v1.
- No faculty-facing dashboards or question-moderation workflows.
- No mobile native app — web only (responsive design covers mobile).
- No payment, subscription, or premium tier — 100% free.
- No auto-grading of Subjective questions — student self-assesses.
- No content for semesters beyond Sem 1 BTC CS/IT.
- No AIE Practical/Skill quizzes in v1 (content not available).
- No email notifications or push notifications in v1.
- No offline mode.
- No question import/export (CSV, etc.) in v1.

---

## 6. MVP Scope

### 6.1 In Scope

- Student auth (email/password via Supabase)
- Full subject/unit/quiz type/topic navigation for all 6 subjects
- On-demand question generation via Gemini, stored to Supabase Question Bank
- Theory quizzes: 20+ questions per Topic (MCQ + Subjective)
- Practical and Skill quizzes for AM, WT, CCP, SE (confirmed tasks); COA practicals per brief
- Post-quiz Performance Report (score, strong/weak topics, next-step guide)
- Cross-subject performance dashboard
- Achievement system (milestone badges)
- Daily streak tracking + 90-day calendar heatmap
- Cere chatbot widget (Gemini-powered, rate-limited)
- Admin Panel at `/admin`: Question CRUD + Student record search + seeding trigger
- Fun, animated UI: scroll-driven home page, hover effects, card animations
- Fully hosted on Vercel free tier (frontend + serverless functions)
- Supabase free tier for DB and auth

### 6.2 Out of Scope for MVP

- AIE Practical/Skill quizzes — skipped (content not available)
- OAuth / social login — not needed for a college project
- Email notifications — adds complexity with no clear college-project benefit
- Leaderboards / social features — explicitly a non-goal
- Auto-grading of Subjective questions — requires fine-tuned model; deferred to v2
- Mobile native app — responsive web covers the need
- Question import/export tools — admin panel manual CRUD is sufficient

---

## 7. Success Metrics

**Primary**
- **SM-1:** Question Bank coverage — 100% of confirmed Theory Topics (across all 6 subjects × 5 units) have ≥20 questions in DB before submission date. Validates FR-8, FR-9.
- **SM-2:** Quiz completion rate — ≥80% of started quizzes are submitted (not abandoned). Validates FR-10, FR-11, FR-12.

**Secondary**
- **SM-3:** Performance Report usefulness — student follows at least one "What to do next" recommendation in the same session (measured as navigation to a recommended topic). Validates FR-13, FR-14.
- **SM-4:** Chatbot engagement — Cere is used at least once per active student session. Validates FR-19, FR-20.
- **SM-5:** Return engagement — student returns to take a second quiz within 7 days of first quiz. Validates FR-16, FR-17.

**Counter-metrics (do not optimize)**
- **SM-C1:** Gemini API quota usage — do not optimize for maximum question generation; generated questions must be stored and reused. Optimizing for quota efficiency over content quality degrades the Question Bank. Counterbalances SM-1.
- **SM-C2:** Achievement farming — do not make achievements earnable by taking the same quiz repeatedly; milestones must require breadth (different topics/subjects). Counterbalances SM-5.

---

## 8. Open Questions

*All questions resolved.* AIE Practical/Skill — skipped. COA S2 smart parking — included. Achievement names — invented (see FR-16). Subjective UX — model answer shown after student writes their own. Difficulty ratio — 40/40/20. Streak resets at midnight IST. Admin auth — env-var only.

---

## 9. Assumptions Index

- **§3 / Quiz Type** — AIE Practical/Skill content not available; omitted in v1 (decided).
- **§4.1 / FR-1** — No OAuth in v1; email/password only.
- **§4.1 / FR-3** — No admin lockout on failed login; acceptable for a college project.
- **§4.3 / FR-8** — MCQ/Subjective ratio: at least 15 MCQ + 5 Subjective per Theory Topic (20 total minimum).
- **§4.3 / FR-9** — Supabase free tier query returns questions in <500ms under expected load.
- **§4.3 / FR-11** — No auto-grading of Subjective questions in v1; student self-assesses.
- **§4.4 / FR-13** — Weak Topic threshold: <60% score. Strong Topic threshold: >80% score.
- **§4.4 / FR-14** — "Skip" recommendation triggers at 90%+ score across 2+ attempts on a Topic.
- **§4.4 / FR-15** — Study hour recommendations are heuristic (e.g., 1 weak topic = 1 hour), not personalized scheduling.
- **§4.5 / FR-16** — Achievement names are invented (fun-named); thresholds are set by PM (see FR-16 roster).
- **§4.5 / FR-17** — Streak day resets at midnight IST (Asia/Kolkata).
- **§4.6 / FR-21** — Cere rate limit: 10 messages per student per hour.
- **§4.3 / FR-8** — Gemini difficulty distribution assumed 40% Easy / 40% Medium / 20% Hard per Topic.

---

## Addendum

### Tech Stack (confirmed)

- **Frontend:** React + Vite, deployed on Vercel free tier
- **Backend:** Vercel Serverless Functions (`/api/*`) — no separate server
- **Database + Auth:** Supabase free tier (Postgres + Supabase Auth)
- **LLM (primary):** Google Gemini free tier — called server-side, key in Vercel env var
- **LLM (fallback):** Groq free tier
- **Hosting:** Vercel (frontend + functions); Supabase (DB)
- **Cost:** $0

### Question Generation Strategy

- Quiz page loads → frontend calls `/api/quiz?subject=WT&unit=1&type=theory&topic=html-forms`
- Serverless function queries Supabase for existing questions on that topic
- If count ≥ 20 (Theory) or ≥ task count (Practical/Skill): return questions from DB
- If count < threshold: call Gemini with a structured prompt, parse response into Question objects, upsert to Supabase, return to client
- Gemini prompt includes: subject name, unit name, topic name, quiz type, difficulty distribution, output format (JSON array of question objects)

### Visual Design References

- **Primary reference:** dribbble.com/shots/25777665-Interactive-Quiz-Website
- **Secondary reference:** neal.fun (fun, interactive, opinionated web design)
- **Key UI requirements:** Scroll-driven home page reveal animation, hover effects on all cards, animated achievement unlocks, no "technical" color palette (no gray enterprise look), mobile-responsive

### COA Confirmed Practicals and Skills

**Practicals:**
- P1: Study of Evolution of computers, history and generations of computers
- P2: Register transfer operations using an 8-bit register transfer simulator
- P3: Number systems and conversions (decimal, binary, octal, hexadecimal)
- P4: Addressing modes — EA formula identification and problem solving

**Skills:**
- S1: Exploring Functional units of a computer system using Windows Task Manager
- S2: Smart parking management system using micro operations and digital circuits (include in v1)
- S3: Web-based interactive number system simulator
- S4: Karnaugh Map Minimization (2, 3, 4 variable maps)
