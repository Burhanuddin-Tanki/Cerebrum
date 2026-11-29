# Epic 1 Context: Foundation, Auth & Deployment

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Get a live, deployed Cerebrum site on Vercel with a working Supabase backend and all authentication flows in place. This epic produces the scaffold every subsequent epic builds on: the React + Vite project, Vercel serverless function setup, Supabase Auth for students, and a separate admin auth flow at `/admin`. Nothing is real until it's deployed — Story 1.1 ships a live URL on day one so all later work goes to a real environment.

## Stories

- Story 1.1: Project Scaffold & Live Deployment
- Story 1.2: Student Sign-Up, Login & Logout
- Story 1.3: Admin Login at /admin

## Requirements & Constraints

- Student registration and login use Supabase Auth (email + password only; no OAuth).
- Duplicate email on sign-up must show an inline error; failed login must show a generic error without revealing which field is wrong.
- Logout must clear the Supabase session and redirect to the home page from any authenticated route.
- Admin auth is completely separate from Supabase Auth — a custom flow using a password from a server-side environment variable, returning a short-lived JWT (4h expiry). No Supabase Auth is involved.
- All `/admin/*` routes must redirect unauthenticated requests to the `/admin` login page.
- A working `/api/health` function must confirm the Vercel serverless function layer is reachable.
- The entire stack must run on free tiers: Vercel (frontend + functions) and Supabase (Postgres + Auth).
- All secrets (`SUPABASE_URL` is public; `SUPABASE_ANON_KEY` is public; `GEMINI_API_KEY`, `ADMIN_PASSWORD`, `ADMIN_JWT_SECRET` are secret) must be stored as Vercel environment variables. Secret keys must never appear in the client bundle — no `VITE_` prefix on them.

## Technical Decisions

**Layer rule:** React components may only call `/api/*` routes and `supabase.auth.*` for session management. No `supabase.from(...)` DB queries from the client — ever. All data goes through API routes.

**File/naming conventions:**
- React components: `PascalCase.jsx` under `src/pages/` and `src/components/`
- API routes: `kebab-case.js` under `/api/` (Vercel picks these up as serverless functions automatically)
- Shared Supabase client init: `src/lib/supabaseClient.js` (anon key only)
- Shared API wrappers: `src/lib/apiClient.js`

**Admin auth flow:** `POST /api/admin/login` compares `req.body.password` to `process.env.ADMIN_PASSWORD`; on match, signs a JWT with `process.env.ADMIN_JWT_SECRET` (4h expiry) and sets it as an HTTP-only cookie. All `/api/admin/*` routes verify this JWT before executing. Admin panel is a React page at `/admin` — no Supabase Auth involved.

**Student auth flow:** Supabase Auth SDK (`supabase.auth.signUp`, `supabase.auth.signInWithPassword`, `supabase.auth.signOut`). Session is managed by Supabase JS client automatically via localStorage. Protected student routes check for an active session and redirect to login if absent.

**Error response shape:** All `/api/*` routes return `{ data: ... }` on success or `{ error: string }` on failure — no naked values or non-JSON responses.

**Key env vars for this epic:**
- `VITE_SUPABASE_URL` — public, Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — public, Supabase anon key
- `ADMIN_PASSWORD` — secret, checked server-side only
- `ADMIN_JWT_SECRET` — secret, used to sign/verify admin JWT

**Stack versions to use:**
- React 19.3.1, Vite 8.4.0, Node 22 (Vercel runtime)
- @supabase/supabase-js 2.119.2
- react-router-dom 7.18.7

**vercel.json** must configure SPA fallback (all non-API routes serve `index.html`) so react-router-dom handles client-side routing.

## Cross-Story Dependencies

- Story 1.1 must complete (live Vercel URL, env vars set, `/api/health` passing) before 1.2 or 1.3 can be tested end-to-end.
- Story 1.2 produces the authenticated student session that all Epic 2 and 3 stories depend on.
- Story 1.3 produces the admin JWT session that Epic 4 stories depend on.
- Supabase Postgres tables (`questions`, `quiz_attempts`, `achievements`, `streaks`, `cere_usage`) are **not** created in this epic — each later epic creates only the tables its stories need.
