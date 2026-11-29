---
title: 'Epic 1 — Foundation, Auth & Deployment'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: NO_VCS
context:
  - _bmad-output/implementation-artifacts/epic-1-context.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Cerebrum has no codebase, no deployed environment, and no authentication layer. Nothing can be built, tested, or demoed until a live URL exists with working auth.

**Approach:** Scaffold a React + Vite project wired to Supabase and Vercel, deploy it immediately so every subsequent story ships to a real environment, then implement student auth (Supabase Auth) and admin auth (custom JWT at `/admin`) as the two independent auth surfaces the rest of the app depends on.

## Boundaries & Constraints

**Always:**
- Stack: React 19.3.1, Vite 8.4.0, Node 22 (Vercel), @supabase/supabase-js 2.119.2, react-router-dom 7.18.7
- All Vercel serverless functions live under `/api/` as `kebab-case.js` files; Vercel picks them up automatically
- React components: `PascalCase.jsx`; pages under `src/pages/`; shared lib under `src/lib/`
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are the only `VITE_` prefixed vars (public); `ADMIN_PASSWORD` and `ADMIN_JWT_SECRET` are server-side only — never `VITE_` prefixed
- All `/api/*` routes return `{ data: ... }` on success or `{ error: string }` on failure
- Admin JWT: 4h expiry, HTTP-only cookie, signed with `ADMIN_JWT_SECRET`
- No `supabase.from(...)` DB queries from client code — ever (layer rule AD-1)
- `vercel.json` must include SPA fallback so react-router-dom handles all non-API routes

**Never:**
- No OAuth or social login
- No Supabase DB tables created in this epic (tables belong to the epics that need them)
- No admin lockout on failed login
- No student session via custom JWT (students use Supabase Auth exclusively)

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| `/api/health` reachable | GET request | `{ data: { ok: true } }` with 200 | — |
| Student sign-up — new email | Valid email + password | Supabase account created; redirect to `/dashboard` | — |
| Student sign-up — duplicate email | Email already in Supabase Auth | Inline error: "An account with this email already exists" | Show inline, no redirect |
| Student login — correct credentials | Valid email + password | Active session; redirect to `/dashboard` | — |
| Student login — wrong credentials | Bad email or password | "Incorrect email or password" (no field hint) | Show inline |
| Student logout | Authenticated student | Supabase session cleared; redirect to `/` | — |
| Protected route — no session | Unauthenticated GET to `/dashboard` | Redirect to `/login` | — |
| Admin login — correct password | POST `/api/admin/login` with correct `ADMIN_PASSWORD` | HTTP-only JWT cookie set (4h); redirect to admin panel | — |
| Admin login — wrong password | Incorrect password | `{ error: "Access denied" }` | No lockout |
| Admin protected route — no cookie | GET `/admin/questions` without JWT cookie | Redirect to `/admin` login | — |
| Admin protected route — expired cookie | GET `/admin/questions` with expired JWT | Redirect to `/admin` login | — |

</frozen-after-approval>

## Code Map

Greenfield — no existing codebase. Files listed below are to be created.

- `package.json` — project root; Vite + React + all deps
- `vite.config.js` — Vite config; no special plugins needed beyond React
- `vercel.json` — SPA fallback + Node 22 runtime for functions
- `.env.local` — local dev vars (gitignored); mirrors Vercel env vars
- `index.html` — Vite entry point
- `src/main.jsx` — React root; mounts `<App />` with router
- `src/App.jsx` — route definitions (react-router-dom v7); wraps protected routes
- `src/lib/supabaseClient.js` — single Supabase client instance (anon key only)
- `src/lib/apiClient.js` — typed fetch wrappers for all `/api/*` calls
- `src/pages/Home.jsx` — public landing page (placeholder content for now)
- `src/pages/Login.jsx` — student login form
- `src/pages/SignUp.jsx` — student sign-up form
- `src/pages/Dashboard.jsx` — protected student dashboard (placeholder; Epic 2 fills it)
- `src/pages/AdminLogin.jsx` — admin login form at `/admin`
- `src/pages/AdminPanel.jsx` — protected admin panel (placeholder; Epic 4 fills it)
- `src/components/ProtectedRoute.jsx` — HOC redirecting unauthenticated students to `/login`
- `src/components/AdminProtectedRoute.jsx` — HOC verifying admin JWT cookie; redirects to `/admin`
- `api/health.js` — GET; returns `{ data: { ok: true } }`
- `api/admin/login.js` — POST; compares password, signs JWT, sets HTTP-only cookie

## Tasks & Acceptance

**Execution:**

- [x] `package.json` -- create with React 19.3.1, Vite 8.4.0, react-router-dom 7.18.7, @supabase/supabase-js 2.119.2 -- establishes dependency manifest
- [x] `vite.config.js` -- create standard React Vite config -- required for Vite to process JSX
- [x] `vercel.json` -- create with SPA fallback (`"routes": [{"src": "/api/(.*)", "dest": "/api/$1"}, {"src": "/(.*)", "dest": "/index.html"}]`) and `"functions": {"api/**/*.js": {"runtime": "nodejs22.x"}}` -- required for routing and Node 22
- [x] `index.html` -- create Vite entry point with `<div id="root">` -- Vite requirement
- [x] `.gitignore` -- create with node_modules, dist, .env.local -- prevents secrets commit
- [x] `.env.local` -- create with placeholder values for all 4 env vars (gitignored) -- local dev
- [x] `src/lib/supabaseClient.js` -- create; init `createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)` and export -- single client instance used everywhere
- [x] `src/lib/apiClient.js` -- create; export `apiFetch(path, options)` wrapper that sets `Content-Type: application/json` and returns parsed JSON -- consistent API call pattern
- [x] `api/health.js` -- create; export default handler returning `res.json({ data: { ok: true } })` -- confirms serverless layer works
- [x] `api/admin/login.js` -- create; POST handler: compare `req.body.password` to `process.env.ADMIN_PASSWORD`; on match sign JWT (jsonwebtoken, 4h, `process.env.ADMIN_JWT_SECRET`), set as HTTP-only cookie named `admin_token`, return `{ data: { ok: true } }`; on mismatch return 401 `{ error: "Access denied" }` -- admin auth entry point
- [x] `src/components/ProtectedRoute.jsx` -- create; check `supabase.auth.getSession()`; if no session redirect to `/login`; else render children -- guards all student pages
- [x] `src/components/AdminProtectedRoute.jsx` -- create; call `GET /api/admin/verify` (see next task) to validate cookie server-side; on failure redirect to `/admin`; else render children -- guards all admin pages
- [x] `api/admin/verify.js` -- create; GET handler: read `admin_token` cookie, verify JWT with `process.env.ADMIN_JWT_SECRET`; return `{ data: { ok: true } }` on valid or 401 `{ error: "unauthorized" }` on invalid/expired -- used by AdminProtectedRoute
- [x] `src/pages/SignUp.jsx` -- create; form with email + password fields; call `supabase.auth.signUp()`; on success redirect to `/dashboard`; on duplicate email show "An account with this email already exists" inline -- Story 1.2 FR-1
- [x] `src/pages/Login.jsx` -- create; form with email + password; call `supabase.auth.signInWithPassword()`; on success redirect to `/dashboard`; on error show "Incorrect email or password" inline -- Story 1.2 FR-2
- [x] `src/pages/Dashboard.jsx` -- create placeholder: "Dashboard — coming in Epic 2"; protected via `ProtectedRoute` -- confirms auth flow end-to-end
- [x] `src/pages/Home.jsx` -- create placeholder landing page with links to `/login` and `/signup` -- public entry point
- [x] `src/pages/AdminLogin.jsx` -- create; form with single password field; POST to `/api/admin/login`; on success redirect to `/admin/panel`; on error show "Access denied" -- Story 1.3 FR-3
- [x] `src/pages/AdminPanel.jsx` -- create placeholder: "Admin Panel — coming in Epic 4"; protected via `AdminProtectedRoute` -- confirms admin auth flow
- [x] `src/App.jsx` -- create; define routes: `/` → Home, `/login` → Login, `/signup` → SignUp, `/dashboard` → ProtectedRoute(Dashboard), `/admin` → AdminLogin, `/admin/panel` → AdminProtectedRoute(AdminPanel) -- wires all pages
- [x] `src/main.jsx` -- create; render `<BrowserRouter><App /></BrowserRouter>` into `#root` -- React entry

**Acceptance Criteria:**
- Given the project is pushed to main, when Vercel builds it, then the site is live at a Vercel URL with no build errors
- Given env vars are set in Vercel (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, ADMIN_PASSWORD, ADMIN_JWT_SECRET), when `GET /api/health` is called, then `{ data: { ok: true } }` is returned
- Given a new email, when student submits sign-up form, then account exists in Supabase Auth and browser lands on `/dashboard`
- Given an existing email, when student submits sign-up form, then "An account with this email already exists" appears inline
- Given correct credentials, when student submits login form, then browser lands on `/dashboard`
- Given wrong credentials, when student submits login form, then "Incorrect email or password" appears inline
- Given an authenticated student, when they click logout, then session is cleared and browser lands on `/`
- Given no active session, when student navigates to `/dashboard`, then browser redirects to `/login`
- Given correct ADMIN_PASSWORD, when admin submits the `/admin` login form, then HTTP-only cookie is set and browser lands on `/admin/panel`
- Given wrong password, when admin submits the `/admin` login form, then "Access denied" appears inline
- Given no admin cookie, when admin navigates to `/admin/panel`, then browser redirects to `/admin`

## Implementation Notes

## Spec Change Log

## Review Triage Log

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| 1 | `.env.local` committed to diff — secrets risk | `false` | `.gitignore` lists `.env.local`; with no git repo initialised (NO_VCS baseline) the file is not tracked. No real commit occurred. | rejected |
| 2 | `apiFetch` calls `res.json()` unconditionally; throws on non-JSON 500 response | `medium` | Confirmed: `apiClient.js:9` — `return res.json()` with no `res.ok` check. `AdminLogin.jsx` has no try/catch; a Vercel function crash leaves button stuck. | patch → fixed: replaced with `res.text()` + `JSON.parse` with catch |
| 3 | `ProtectedRoute` no `.catch()` on `getSession()` — network error leaves route loading forever | `medium` | Confirmed: `ProtectedRoute.jsx:9` — `.then()` only. Network rejection leaves `status='loading'`, renders `null` indefinitely. | patch → fixed: added `.catch(() => setStatus('unauthenticated'))` |
| 4 | `AdminLogin.jsx` no try/catch around `apiFetch` — loading stuck on throw | `medium` | Confirmed: `AdminLogin.jsx:16` — `await apiFetch(...)` with no catch. Groups with finding 2 (same root: `apiFetch` can throw). | patch → fixed: wrapped in try/catch, `setLoading(false)` in catch |
| 5 | `api/admin/login.js` cookie missing `Secure` flag | `low` | Confirmed: Set-Cookie header omits `Secure`. Vercel is HTTPS-only so real exposure is minimal but flag is required for defence-in-depth. Fix: 1-word addition. | patch → fixed: appended `; Secure` |
| 6 | `SignUp.jsx` no handling for email-confirmation flow | `defer` | Real gap but product/config decision: depends on whether Supabase email confirmation is enabled. Spec says "account created → redirect to /dashboard" without addressing confirmation flow. Not caused by this story's code. | deferred |
| 7 | `SignUp.jsx` brittle `includes('already')` string match for duplicate-email error | `low` | Confirmed: `SignUp.jsx:20`. Supabase current message contains "already" but could change. Fix: also check `signUpError.code === 'user_already_exists'`. | patch → fixed: dual check on code + message |
| 8 | `Login.jsx` no `setLoading(false)` before `navigate()` on success | `false` | Navigation unmounts the component immediately; React state updates on unmounted components are no-ops and produce no defect. | rejected |
| 9 | No 404/catch-all route — unknown paths render blank page | `low` | Confirmed: `App.jsx` has no `path="*"` route. Users navigating to `/foo` see blank page. Trivial fix: 1-line catch-all. | patch → fixed: added `<Route path="*" element={<Navigate to="/" replace />} />` |
| 10 | `vercel.json` SPA catch-all also matches unknown `/api/*` paths — ordering note | `false` | Routes evaluate in order; `/api/(.*)` is listed first. Vercel function resolution takes precedence before route rules. No real defect. | rejected |
| 11 | `ADMIN_JWT_SECRET` undefined causes uncaught throw in `api/admin/login.js` | `medium` | Confirmed: `jwt.sign({}, undefined, ...)` throws `Error: secretOrPrivateKey must have a value`. Not caught → serverless function 500 crash instead of clean error. | patch → fixed: added guard before `jwt.sign` returning 500 `{ error: 'Server misconfigured' }` |
| 12 | `supabaseClient.js` no guard for undefined env vars | `low` | Confirmed: `createClient(undefined, undefined)` is called. SDK accepts it but all auth calls fail silently at runtime. This is a deploy-config issue; a code guard adds no protection in a correct deployment. Fix adds noise for no gain. | rejected (fix more complex than harm warrants for a correctly deployed app) |
| 13 | `main.jsx` no null guard for `getElementById('root')` | `false` | `index.html` guarantees `<div id="root">` exists. The scenario (missing element) cannot be reached in this codebase. | rejected |
| 14 | `api/admin/verify.js` accepts any HTTP method | `low` | Confirmed: no method guard. Only reads a cookie — no mutation possible. No security or functional impact. Fix is cosmetic. | rejected (no harm in everyday use; fix adds complexity) |
| 15 | No automated tests — admin auth bypass and ProtectedRoute bypass would ship undetected | `defer` | Confirmed: zero test files, no test framework in `package.json`. Pre-existing gap; spec verification section only requires `npm run build` and manual checks. Test infrastructure is out of Epic 1 scope. | deferred |

## Verification

**Commands:**
- `npm run build` -- expected: exits 0, no TypeScript/JSX errors
- `curl https://<vercel-url>/api/health` -- expected: `{"data":{"ok":true}}`

**Manual checks:**
- Sign up with new email → lands on /dashboard placeholder
- Sign up with same email again → inline error shown
- Log in with correct creds → lands on /dashboard
- Log out → redirected to /
- Navigate to /dashboard while logged out → redirected to /login
- POST correct admin password to /api/admin/login → cookie set, lands on /admin/panel
- Navigate to /admin/panel without cookie → redirected to /admin
