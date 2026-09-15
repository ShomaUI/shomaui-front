# Talimio frontend

Education discovery and community frontend built with Next.js and shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```

## Route groups

The App Router uses separate groups for public pages, personal accounts, and
each organization or staff area. Parenthesized group names do not appear in URLs.

| Group            | URL             | Page                    |
| ---------------- | --------------- | ----------------------- |
| `(public)`       | `/`             | Public placeholder      |
| `(auth)`         | —               | Authentication layout   |
| `(account)`      | `/account`      | Shaxsiy kabinet         |
| `(teacher)`      | `/teacher`      | O‘qituvchi kabineti     |
| `(center)`       | `/center`       | O‘quv markazi kabineti  |
| `(kindergarten)` | `/kindergarten` | Bog‘cha kabineti        |
| `(school)`       | `/school`       | Maktab kabineti         |
| `(university)`   | `/university`   | Universitet kabineti    |
| `(partner)`      | `/partner`      | Hamkor kabineti         |
| `(admin)`        | `/admin`        | Administrator kabineti  |

Each group has a Server Component `layout.tsx` that imports its corresponding
component from `layouts/<group>` and passes through its children. Cabinet pages
include an explicit URL segment, for example `app/(center)/center/page.tsx`, so
the groups have distinct routes.

Each of the 10 groups has its own folder under `layouts`. The `index.tsx` file
defines a `const Index` arrow component and exports it as default. These
components use the default-export pattern below. The public layout composes a
fixed header, Sidebar navigation, page content and a mobile drawer. The account
layout checks the session; the other cabinet layouts pass through children.

```tsx
import type { ReactNode } from "react"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return children
}

export default Index
```

```text
layouts/auth/
└── index.tsx
```

Route layouts compose the extracted components like this:

```tsx
import type { ReactNode } from "react"

import Layout from "layouts/auth"

const Index = ({ children }: Readonly<{ children: ReactNode }>) => {
  return <Layout>{children}</Layout>
}

export default Index
```

The `layouts/*` alias in `tsconfig.json` maps these imports to `./layouts/*`.
The existing `@/*` alias remains available for other imports.

`(auth)` provides the shared authentication layout and phone/password pages.

`app/layout.tsx` remains the only root layout and owns the HTML document, fonts,
global styles, `ThemeProvider`, `QueryProvider`, and `AuthProvider`.

Cabinet pages are placeholders. Organization/staff permissions and organization modules are not implemented yet.
The personal `/account` area uses the cookie session described below. Organization URLs
do not include an ID; active organization selection will be added later.

## Public placeholder sahifalari

Public yo‘nalishlar hozircha umumiy placeholder ko‘rinishida ishlaydi. URLlar
saqlangan va keyingi bosqichda ularga katalog, lenta, kurs hamda vakansiya
funksiyalari ulanadi:

| URL                     | Sarlavha              |
| ----------------------- | --------------------- |
| `/`                     | Talimio               |
| `/explore`              | Ta’lim topish         |
| `/courses`              | Video kurslar         |
| `/jobs`                 | Ish o‘rinlari         |
| `/saved`                | Saqlanganlar          |
| `/teachers/[slug]`      | O‘qituvchi profili    |
| `/organizations/[slug]` | Tashkilot profili     |
| `/courses/[slug]`       | Kurs tafsilotlari     |
| `/jobs/[slug]`          | Vakansiya tafsilotlari |

`layouts/public/index.tsx` fixed header, shadcn Sidebar va public kontentni
`SidebarProvider` orqali birlashtiradi. Navigatsiya
`layouts/public/aside/index.tsx` ichidagi shadcn Sidebar komponentlaridan
foydalanadi: 1024px va undan katta ekranlarda Sidebar doim ochiq, kichik
ekranlarda esa header triggeri orqali Sidebar’ning Sheet ko‘rinishi ochiladi.
Public shell’da mobil footer ishlatilmaydi. Header ichidagi `search.tsx`,
`create.tsx`, `notification.tsx` va `user.tsx` alohida qismlar sifatida ishlaydi.
Search `/explore?q=...`ga, profil va yaratish `/account`ga olib boradi;
bildirishnomalar hozircha tez orada panelini ko‘rsatadi. Public sahifalar
`const Index` va `export default Index` patternidan foydalanadi. Dinamik detail
routelari hozircha istalgan slug uchun placeholder qaytaradi. Demo ma’lumotlar,
IndexedDB, filtrlar va public API integratsiyasi qo‘shilmagan.

## Data fetching

All 10 hooks from [Shoma UI's Data Fetching category](https://www.shomaui.uz/hooks)
are installed in `hooks/api`:

- `useApi`: shared Axios client, also exported as `request`.
- `useGetQuery`: GET requests with TanStack Query state and caching.
- `usePostQuery`, `usePutQuery`, `usePatchQuery`, `useDeleteQuery`: mutations
  with optional cache invalidation.
- `useInfiniteQuery`: paginated requests with `buildParams` and
  `getNextPageParam`.
- `useUploadQuery`: multipart uploads using `FormData`.
- `useWebSocket`: native WebSocket connections and reconnection controls.
- `useWebSocketQuery`: WebSocket messages that update or invalidate query data.

The root layout includes `QueryProvider` from `@/providers/query`, so client
components throughout the app can use these hooks. Query defaults live in
`providers/query/query-client.ts`.

The Axios client in `hooks/api/use-api.ts` uses `NEXT_PUBLIC_API_BASE_URL`
(default `http://localhost:3002/api`) and sends credentials. Paths passed to
API hooks are relative to that API prefix; do not include `/api` twice.
The example endpoint below is illustrative.

```tsx
"use client"

import { useGetQuery } from "@/hooks/api/use-get-query"

type Course = { id: string; title: string }

export function CourseList({ organizationId }: { organizationId: string }) {
  const { data, isPending, isError } = useGetQuery<Course[]>({
    url: "/courses",
    params: { organizationId },
    queryKey: ["courses", organizationId],
  })

  if (isPending) return <p>Loading courses...</p>
  if (isError) return <p>Could not load courses.</p>

  return (
    <ul>
      {data?.data.map((course) => (
        <li key={course.id}>{course.title}</li>
      ))}
    </ul>
  )
}
```

GET hooks return an Axios response: the response body is in `data.data`.
Include request parameters and organization/user scope in `queryKey` whenever
they affect the response; `useGetQuery` defaults to `[url]`. For mutations,
`listKey` selects the queries to invalidate and falls back to `queryKey`.

The `@shomaui` registry is configured in `components.json`. Install additional
Shoma UI items with `npx shadcn@latest add @shomaui/<name>`.


## Local authentication

Use Node 24.15.0 for both applications. In `backend-app`, follow its README to
start PostgreSQL, set up `.env`, and run `npm run db:deploy` before starting the
API with `npm run start:dev`. The initial migration creates the auth tables.

In this frontend:

```sh
cp .env.example .env.local
npm install
npm run dev -- --port 3000
```

Open `http://localhost:3000`; use `localhost` consistently instead of mixing it
with `127.0.0.1`. Backend defaults are `API_ORIGIN=http://localhost:3002` and
`FRONTEND_ORIGIN=http://localhost:3000`. If port 3000 is occupied, select an
explicit frontend port and set the backend process's `FRONTEND_ORIGIN` to match.
For example: frontend `npm run dev -- --port 3100`, backend
`FRONTEND_ORIGIN=http://localhost:3100 npm run start:dev`.
Do not let Next automatically take port 3002, which belongs to the API.
`NEXT_PUBLIC_API_BASE_URL` is public configuration, never a secret.

### Flows and sessions

- Sign up with an Uzbek phone number (`+998` and nine digits) and a password
  of 6–128 characters. Enter the six-digit `[LOCAL OTP]` from the **backend
  terminal**. No SMS is sent in this local version.
- Registration verifies the phone and signs in. `/set-password` was removed.
- Forgot password → recovery OTP → new password → sign in. Replacing the
  password revokes every session. The reset grant is one-use and lasts ten minutes.
- `/account` and its children require a session. The browser first shows a
  session check; NestJS remains responsible for authorizing private API data.
  Other cabinet placeholders do not yet have role checks.
- Successful login returns to a validated local `/account` destination, or
  `/account` by default. Signing out revokes the current browser session and
  returns to the public home page.
- Access/refresh tokens stay in HttpOnly cookies. Access lasts 15 minutes;
  the session has a fixed 30-day deadline. The API client handles CSRF and
  refresh without exposing these tokens to application code.
- TanStack Query owns current-user state. BroadcastChannel synchronizes
  login/logout across tabs, and Web Locks coordinate cookie-changing requests
  in current browsers. Protected content stays hidden while the session is
  unknown or the API is unavailable; `Retry` checks it again.
- OTP challenge metadata and absolute deadlines are stored per tab in
  `sessionStorage` to survive reload. Passwords and entered OTPs are never
  persisted. The server remains authoritative for expiry, attempts, and rate limits.
- Existing-account registration and unknown-account recovery intentionally
  return generic accepted responses; they do not send an OTP for an ineligible phone.

### Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Vitest covers CSRF recovery, parallel/tab refresh, stale responses, identity/cache
changes, error states, safe return URLs, and persisted OTP/reset metadata.
Backend API tests use the separate guarded local `_test` database. Browser checks
exercise real registration, reload/resend, login/logout, password recovery,
multiple tabs, protected redirects and unavailable-backend recovery.
# shomaui-front
