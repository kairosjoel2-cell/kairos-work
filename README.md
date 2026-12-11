# KAIROS Workspace

A premium, full-stack digital workspace for individuals, creators, developers and small teams to manage projects, tasks, and productivity — with team workspaces, role-based permissions, and real database-backed authorization.

![Stack](https://img.shields.io/badge/Next.js-14-black) ![Stack](https://img.shields.io/badge/TypeScript-5-blue) ![Stack](https://img.shields.io/badge/Supabase-Postgres-green) ![Stack](https://img.shields.io/badge/TailwindCSS-3-38bdf8)

---

## Features

### Authentication
- Email/password registration with email confirmation flow
- Login with protected, server-side session handling
- Password recovery (email reset link → secure reset page)
- User profile management (name, avatar URL)
- Middleware-level route protection + per-page checks

### Dashboard
- Time-aware welcome section
- Project overview cards with live progress
- Task statistics (open, completed, overdue, due-soon)
- Task distribution analytics
- Recent activity feed across workspaces

### Project Management
- Create / edit / delete projects with descriptions and deadlines
- Five-state status lifecycle (planning → active → on hold → completed → archived)
- Progress tracking computed from actual task completion
- Per-workspace project organization

### Task Management
- Create and assign tasks to workspace members
- Four priority levels and four workflow statuses
- Due dates with overdue detection
- Server-side filtering and search
- Inline status/priority updates (assignees can update their own tasks)

### Team Workspaces
- Create workspaces (atomic DB function)
- Invite members via single-use tokenized links
- Role-based permissions: **owner / admin / member / viewer**
- Shared projects, member management, workspace settings

### Notifications
- In-app notification center with unread badge
- Task-assignment notifications
- Deadline reminder generation (24h window, deduplicated)
- Mark one / mark all read

### Administration
- Platform admin console (role-gated, server-checked)
- User management table
- Workspace management with member/project counts
- Platform statistics

## Security model

- **Row Level Security on every table.** All client queries run through the anon key and are bounded by RLS policies — a user can only ever read/write rows their membership allows.
- **Server-side authorization** in every server action (role checks) *plus* RLS as the final authority.
- **No service-role key in the client.** Only the anon key ships to the browser. The service role key is documented as server-only and is not required for normal operation.
- **Input validation** on every mutation with Zod, re-validated server-side.
- Secrets are never committed (`.gitignore` blocks all `.env*` files).

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, Server Components, Server Actions) |
| Language | TypeScript (strict) |
| Database | Supabase Postgres |
| Auth | Supabase Auth (email/password) |
| Styling | Tailwind CSS 3 with custom dark design system |
| Fonts | Space Grotesk (display) + DM Sans (body) via `next/font` |
| Validation | Zod |
| State | React 18 `useActionState` progressive-enhancement forms |

## Project structure

```
kairos-workspace/
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql     # tables, RLS, triggers, indexes
│       └── 0002_rpc_helpers.sql        # atomic RPCs (workspace create, invites, reminders)
├── src/
│   ├── middleware.ts                   # session refresh + route protection
│   ├── app/
│   │   ├── (auth)/                     # login, register, forgot-password
│   │   ├── (app)/                      # protected: dashboard, projects, tasks,
│   │   │                               # workspaces, notifications, settings, admin
│   │   ├── auth/                       # callback, reset-password, confirmed
│   │   ├── actions/                    # server actions (auth + data)
│   │   ├── layout.tsx / page.tsx / globals.css / not-found.tsx
│   ├── components/                     # shell, nav, forms, UI primitives
│   └── lib/                            # supabase clients, types, validation, access
├── scripts/check-env.mjs
├── .env.example
└── package.json
```

## Getting started

### 1. Prerequisites
- Node.js 18.17+
- A free [Supabase](https://supabase.com) project

### 2. Configure Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the contents of `supabase/migrations/0001_initial_schema.sql`, then `supabase/migrations/0002_rpc_helpers.sql`. (CLI users: `supabase db push`.)
3. In **Authentication → URL Configuration**, set:
   - Site URL: `http://localhost:3000` (or your production URL)
   - Add redirect URLs: `http://localhost:3000/auth/callback` and your production `https://your-domain.com/auth/callback`
4. In **Authentication → Providers → Email**, keep *Confirm email* enabled (recommended). For local testing you can disable it.

### 3. Environment variables

Copy the template and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Scope | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Client + server | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Client + server | Public anon key (RLS-protected) |
| `NEXT_PUBLIC_SITE_URL` | recommended | Client + server | Public origin used to build auth email links |


### 4. Install and run

```bash
npm install
npm run dev          # http://localhost:3000
```

Useful scripts:

```bash
npm run build        # production build
npm run typecheck    # tsc --noEmit
npm run check-env    # verify required env vars are set
```

### 5. First admin account

After the first account is registered, run this once in the Supabase SQL Editor as the database owner (the function is deliberately not callable by ordinary client sessions):

```sql
select public.promote_first_admin();
```

(You can also promote any user manually: `update public.profiles set role = 'admin' where id = '<user-uuid>';`)

## Verification

A GitHub Actions workflow runs `npm install`, `npm run typecheck`, and `npm run build` on pushes to the app branch and on pull requests targeting `main`. It uses placeholder public Supabase values for compilation only; it does not connect to a real database.

## Deployment (Vercel)

1. Push this repository to GitHub (it already is — see below).
2. In Vercel, **Add New → Project** and import the repo. The Next.js preset is detected automatically.
3. Add the environment variables from the table above in **Project → Settings → Environment Variables** (set `NEXT_PUBLIC_SITE_URL` to your production URL, e.g. `https://your-app.vercel.app`).
4. In Supabase **Authentication → URL Configuration**, add `https://your-app.vercel.app/auth/callback` to the redirect allow-list.
5. Deploy. Every push to the production branch redeploys automatically.

## Database schema overview

| Table | Purpose |
|---|---|
| `profiles` | User profile rows, platform role (`member`/`admin`) |
| `workspaces` | Team containers |
| `workspace_members` | Membership + role (`owner/admin/member/viewer`) |
| `invites` | Single-use tokenized invites |
| `projects` | Projects with status + deadline |
| `tasks` | Tasks with priority, status, assignee, due date |
| `activities` | Workspace activity feed |
| `notifications` | Per-user in-app notifications |

Key RPCs: `create_workspace_with_owner`, `accept_workspace_invite`, `revoke_invite`, `update_task_status`, `notify_task_assignee`, `promote_first_admin`, `generate_deadline_notifications`.

Security notes:
- Workspace-membership policies use SECURITY DEFINER helpers to avoid recursive RLS evaluation.
- Invite acceptance checks that the signed-in account email matches the invited email; invite roles cannot grant workspace ownership.
- Assignees can update task status only. Other task changes require a workspace writer role.
- SECURITY DEFINER RPCs have explicit EXECUTE grants; admin bootstrap and deadline fan-out are restricted to trusted database/service-role execution.
- Explicit grants are included for authenticated Data API access because new Supabase projects may not expose newly created public tables by default.

## Notes and limitations

- Deadline reminders run via `generate_deadline_notifications()`; schedule it with a Supabase cron (pg_cron) or call it from any scheduled job.
- Supabase Auth stores email addresses; `profiles` intentionally does not duplicate them.
- File uploads are not part of the scope; the schema is ready for a Supabase Storage bucket if needed later.

## License

MIT — use it, ship it, make it yours.
