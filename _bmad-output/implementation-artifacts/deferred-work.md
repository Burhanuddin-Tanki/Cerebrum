- source_spec: `_bmad-output/implementation-artifacts/spec-epic-1-foundation-auth-deployment.md`
  summary: SignUp.jsx navigates to /dashboard immediately after signUp without checking data.session; if Supabase email confirmation is enabled, user is bounced back to /login with no explanation.
  evidence: supabase.auth.signUp returns no error but no active session when email confirmation is on; ProtectedRoute then redirects the user back to /login. Resolution depends on Supabase project settings; a "Check your email" state should be handled.

- source_spec: `_bmad-output/implementation-artifacts/spec-epic-1-foundation-auth-deployment.md`
  summary: No automated test infrastructure exists; admin auth bypass and student route guard bypass would ship undetected.
  evidence: package.json lists no test framework (vitest/jest/cypress/playwright); no *.test.* or *.spec.* files exist under src/ or api/. Epic 1 spec verification is manual-only. Test coverage should be added in a future story.
