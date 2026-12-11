# KAIROS Workspace

A premium, production-ready digital workspace for individuals, creators, developers and small teams — manage **projects, tasks, team workspaces, notifications and productivity** in one cinematic dark interface.

![Stack](https://img.shields.io/badge/Next.js-14-black) ![Stack](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e) ![Stack](https://img.shields.io/badge/TailwindCSS-3-38bdf8) ![Stack](https://img.shields.io/badge/TypeScript-5-3178c6)

---

## Features

### Authentication
- Email/password **registration** with live password-strength rules
- **Login** with server-side validation and secure httpOnly session cookies
- **Password recovery** (email reset link → code exchange → new password)
- **Protected routes** via middleware (session refresh + redirects)
- **User profile management**: name, bio, avatar upload (Supabase Storage)
- Optional **Google OAuth** (auto-enabled when the provider is configured in Supabase)

### Dashboard
- Time-aware welcome section
- Project overview with per-project progress bars
- Task statistics (done / in progress / overdue)
- Productivity analytics: completion ring + 7-day completion chart
- Upcoming deadlines and recent activity feed

### Projects
- Create / edit / delete projects with name, description, status, deadline
- 5 status stages: planning → active → review → completed → archived
- Automatic progress tracking from task completion
- Project detail page with integrated task board

### Tasks
- Create, assign, complete and delete tasks
- 4 priority levels (low / medium / high / urgent) + 3 statuses
- Due dates with overdue / due-today / due-soon badges
- Full-text **search** + filters (status, priority, assignment)
- Assignee notifications and completion notifications

### Team Workspaces
- Create workspaces (a personal workspace is auto-created at signup)
- Invite members by email with **role-based permissions**:
  - `owner` — full control, can delete workspace
  - `admin` — manage members and projects
  - `member` — create and edit work
  - `viewer` — read-only
- Shared projects across members; role changes and member removal

### Notifications
- In-app notification center with unread badge (polls every 30s)
- Task assigned / task completed / workspace events
- Mark-all-read; per-user Row Level Security

### Administration (platform admins)
- Protected admin area (`profiles.role = 'admin'` + server-side guard)
- Platform statistics: users, workspaces, projects, tasks
- User management: search, promote/demote, delete (service-role API)
- Workspace management: view owners, delete workspaces

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, React 18, TypeScript) |
| Database | Supabase PostgreSQL |
| Auth | Supabase Auth (`@supabase/ssr` cookie sessions) |
| Styling | Tailwind CSS (custom dark design system) |
| Fonts | Space Grotesk (display) + DM Sans (body) via `next/font` |
| Validation | Zod (client + server) |
| Icons | lucide-react |

## Architecture

```
app/
  (dashboard)/            # Authenticated area (guarded layout)
    dashboard/            # Analytics dashboard
    projects/[id]/        # Project list + detail with task board
    tasks/                # Cross-project task list with filters
    workspaces/           # Team workspace management
    settings/             # Profile + password
    admin/                # Platform administration
  api/
    auth/                 # login, register, signout, password-reset, update-password, oauth
    projects/[id]/        # CRUD + role checks
    tasks/[id]/           # CRUD + assignment notifications
    workspaces/[id]/      # update, members, invites, role changes
    profile/              # profile update, avatar upload, password change
    notifications/        # list + mark read
    admin/                # users + workspaces management (service role)
components/               # Sidebar, topbar, badges, toasts, states, rings
lib/
  supabase/               # server client + admin client (service role)
  session.ts              # requireSession / requireAdmin guards
  validations.ts          # Zod schemas
  types.ts / utils.ts
supabase/migrations/      # Complete SQL schema + RLS policies
middleware.ts             # Session refresh + route protection
```

**Security model**
- Browser uses the anon key only; every table is protected by **Row Level Security**.
- All mutations pass through API routes that verify the session **and** re-check workspace membership/role server-side.
- The `SUPABASE_SERVICE_ROLE_KEY` is used exclusively inside server-only admin routes — never shipped to the browser.
- Middleware refreshes auth cookies and redirects unauthenticated users before protected pages render.

---

## Quick Start

### 1. Create a Supabase project
1. Go to [database.new](https://database.new) and create a project.
2. Open **SQL Editor** → **New query**, paste the entire contents of
   [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) and **Run**.
   This creates all tables, triggers, indexes, RLS policies and storage buckets.

### 2. Configure authentication (recommended settings)
In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (or your production URL)
- **Redirect URLs**: add `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password`

For production email delivery, configure SMTP under **Authentication → SMTP** (otherwise use the built-in rate-limited sender for testing).

### 3. Run the app

```bash
git clone https://github.com/kairosjoel2-cell/kairos-work.git
cd kairos-work
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), register an account, and start building.

> **Making yourself a platform admin:** after registering, run in the Supabase SQL Editor:
> ```sql
> update public.profiles set role = 'admin' where email = 'your-email@example.com';
> ```

### 4. Environment variables

| Variable | Required | Scope | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Public | Supabase anon key (safe for browser, RLS-protected) |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | **Server only** | Admin operations (user management). Never expose to the client. |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public | App URL used in auth email links |

## Scripts

```bash
npm run dev        # start dev server
npm run build      # production build
npm run start      # run production build
npm run lint       # ESLint
npm run typecheck  # TypeScript check
```

---

## Deployment (Vercel)

1. Push/sync this repository to GitHub.
2. In [Vercel](https://vercel.com), **Add New → Project** and import the repo (framework auto-detected: Next.js).
3. Add the four environment variables above in **Project → Settings → Environment Variables**.
4. In Supabase **Authentication → URL Configuration**, set:
   - Site URL: `https://your-app.vercel.app`
   - Redirect URLs: `https://your-app.vercel.app/auth/callback`, `https://your-app.vercel.app/reset-password`
5. Deploy. Every push to `main` triggers a new deployment.

---

## Smoke Test Checklist (run after setup)

- [ ] Register → dashboard with personal workspace auto-created
- [ ] Login / logout; unauthenticated access to `/dashboard` redirects to `/login`
- [ ] Password reset email → reset-password page → sign in with new password
- [ ] Create project → appears on dashboard & projects; progress updates with tasks
- [ ] Create/complete/delete tasks; overdue and due-today badges render
- [ ] Task search + status/priority/assignment filters
- [ ] Create workspace → invite member by registered email → change role → remove member
- [ ] Viewer role cannot create projects/tasks (403)
- [ ] Notifications bell shows assignment events; mark all read works
- [ ] Settings: profile save, avatar upload, password change
- [ ] Admin panel: stats, role changes, user deletion, workspace deletion (non-admins get 403)
- [ ] `npm run build` and `npm run typecheck` pass

## License

MIT
