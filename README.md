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

| Group            | URL             | Page                   |
| ---------------- | --------------- | ---------------------- |
| `(public)`       | `/`             | Public placeholder     |
| `(auth)`         | —               | Authentication layout  |
| `(account)`      | `/account`      | Shaxsiy kabinet        |
| `(teacher)`      | `/teacher`      | O‘qituvchi kabineti    |
| `(center)`       | `/center`       | O‘quv markazi kabineti |
| `(kindergarten)` | `/kindergarten` | Bog‘cha kabineti       |
| `(school)`       | `/school`       | Maktab kabineti        |
| `(university)`   | `/university`   | Universitet kabineti   |
| `(partner)`      | `/partner`      | Hamkor kabineti        |
| `(admin)`        | `/admin`        | Administrator kabineti |

Each group has a Server Component `layout.tsx` that imports its corresponding
component from `layouts/<group>` and passes through its children. Cabinet pages
include an explicit URL segment, for example `app/(center)/center/page.tsx`, so
the groups have distinct routes.

Each of the 10 groups has its own folder under `layouts`. The `index.tsx` file
defines a `const Index` arrow component and exports it as default. These
components use the default-export pattern below. The public layout composes a
fixed header, Sidebar navigation, page content and a mobile drawer. All cabinet
layouts pass through children without session checks.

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
global styles, `ThemeProvider`, `QueryProvider`, and the notification toaster.

Cabinet pages are placeholders. Organization/staff permissions and organization modules are not implemented yet.
The personal `/account` area opens directly without authentication. Organization URLs
do not include an ID; active organization selection will be added later.

## Public placeholder sahifalari

Public yo‘nalishlar hozircha umumiy placeholder ko‘rinishida ishlaydi. URLlar
saqlangan va keyingi bosqichda ularga katalog, lenta, kurs hamda vakansiya
funksiyalari ulanadi:

| URL                     | Sarlavha               |
| ----------------------- | ---------------------- |
| `/`                     | Talimio                |
| `/explore`              | Ta’lim topish          |
| `/courses`              | Video kurslar          |
| `/jobs`                 | Ish o‘rinlari          |
| `/saved`                | Saqlanganlar           |
| `/teachers/[slug]`      | O‘qituvchi profili     |
| `/organizations/[slug]` | Tashkilot profili      |
| `/courses/[slug]`       | Kurs tafsilotlari      |
| `/jobs/[slug]`          | Vakansiya tafsilotlari |

`layouts/public/index.tsx` fixed header, shadcn Sidebar va public kontentni
`SidebarProvider` orqali birlashtiradi. Navigatsiya
`layouts/public/aside/index.tsx` ichidagi shadcn Sidebar komponentlaridan
foydalanadi: 1024px va undan katta ekranlarda Sidebar doim ochiq, kichik
ekranlarda esa header triggeri orqali Sidebar’ning Sheet ko‘rinishi ochiladi.
Public shell’da mobil footer ishlatilmaydi. Header ichidagi `search.tsx`,
`create.tsx`, `notification.tsx` va `user.tsx` alohida qismlar sifatida ishlaydi.
Search `/explore?q=...`ga, yaratish `/account`ga olib boradi. Profil menyusida
`/sign-in`, `/sign-up`, `/account` havolalari va tema tanlash mavjud;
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

The Axios client in `hooks/api/use-api.ts` has a 15-second timeout and no
configured backend, authentication interceptors, or forced cross-origin
credentials. `useApi` and the named `request` export share the same client.
Existing pages do not call these hooks or open application WebSockets.
QueryProvider alone does not send requests.

For a future integration, supply a URL or Axios `config.baseURL` explicitly.
Relative URLs resolve against the frontend origin. The example below is
illustrative and is not mounted by the application.

```tsx
"use client"

import { useGetQuery } from "@/hooks/api/use-get-query"

type Course = { id: string; title: string }

export function CourseList({
  organizationId,
  apiBaseURL,
}: {
  organizationId: string
  apiBaseURL: string
}) {
  const { data, isPending, isError } = useGetQuery<Course[]>({
    url: "/courses",
    config: { baseURL: apiBaseURL },
    params: { organizationId },
    queryKey: ["courses", apiBaseURL, organizationId],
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

## Authentication UI

The six authentication routes are standalone client pages. Each form lives in
its own `app/(auth)/<route>/page.tsx`; there is no shared `components/auth` folder.

- `/sign-in` and `/sign-up`: Uzbek phone number and password forms, with password
  visibility controls.
- `/forgot-password`: phone number form.
- `/verify` and `/reset-verify`: six-digit code entry and resend controls.
- `/reset-password`: new password form with a visibility control.

These pages provide UI and local validation only. Phone numbers must use `+998`
followed by nine digits; passwords must contain 6–128 characters. Shared schemas
remain in `lib/auth-validation.ts`.

Valid form submissions, completing a six-digit code, and resend clicks display
“This feature is not available yet.” Entered values remain in the form. These
actions do not call an API, send codes, create sessions, write browser storage,
or navigate automatically. Navigation links use fixed auth route URLs; `next`
query parameters are not processed. All six pages can be opened directly.

Backend authentication, OTP delivery, expiry timers, and protected account flows
are not connected. The `/account` placeholder remains directly accessible.

### Verification

```sh
npm run typecheck
npm run lint
npm run build
```

Check all six routes for local validation, password visibility, six-digit OTP
entry, informational toasts, and navigation links. Submit and resend must keep
the current page and entered values without authentication network requests.
