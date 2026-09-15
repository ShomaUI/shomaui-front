# Auth integration verification

Verified locally on 2026-09-14 with Node.js 24.15.0.

| Project | Check | Result |
| --- | --- | --- |
| Frontend | `npm test` | 21 tests passed across 5 files |
| Frontend | `npm run typecheck`, `npm run lint`, `npm run build` | Passed |
| Backend | `npm run test:e2e` | 11 tests passed against the separate local `talimio_auth_test` database |
| Backend | `npm run typecheck`, `npm run lint`, `npm run build` | Passed |

The initial migration was applied to the local development database. Backend
build verification also checks that `dist/main.js` exists after repeated builds.

## Real browser checks

- Guest `/account?section=courses` redirects to sign-in and returns to the same
  destination after authentication.
- Phone/password registration, OTP rejection, resend, rejection of the previous
  code, and successful verification work against the real API.
- Reload preserves the challenge, phone, and countdown rather than restarting
  the timer. Reload also preserves an authenticated session.
- Incorrect credentials show a form error; correct credentials sign in.
- Login and logout propagate between two tabs. Logout returns the initiating
  tab to `/`, and the other protected tab returns to sign-in.
- The profile menu reflects guest and authenticated states.
- Recovery OTP opens reset-password; reloading retains the reset step. Saving
  a new password returns to sign-in with a success message. The old password
  fails and the new password works.
- With the API stopped, failed logout keeps the account visible and reports
  failure. Reload shows a session error with Retry. Restarting the API and
  retrying restores the session.
- `/set-password` returns 404. A reset-password visit without a local reset
  grant returns to forgot-password.

## Automated edge cases

Frontend tests cover CSRF recovery and its single retry, concurrent tab refresh,
safe handling of refresh conflicts and network errors, identity broadcasts,
cancellation of stale responses, current-user/cache transitions, safe return
URLs, persisted OTP metadata, server-based cooldowns, and duplicate OTP submit
prevention.

Backend tests use a recording OTP sender and controlled time to cover expired
and invalid OTPs, resend invalidation, rate limits, account-existence privacy,
CSRF/Origin enforcement, expired and consumed reset grants, password reset
revoking all sessions, refresh rotation/conflicts/replay, and invalid sessions.

## Local preview

Defaults remain frontend `http://localhost:3000` and API
`http://localhost:3002/api`. During verification, an unrelated project occupied
port 3000, so the frontend ran at `http://localhost:3100` and the backend used
the process-only override `FRONTEND_ORIGIN=http://localhost:3100`.

OTP codes are printed only in the local backend terminal. See each project's
README for startup, environment setup, migration, and test commands.
