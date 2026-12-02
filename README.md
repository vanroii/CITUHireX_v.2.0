# CITUHireX – OJT Platform (Next.js + Supabase)

Web-based OJT management platform with four roles — **Student, Company, OJT Coordinator, Administrator** — implementing FR-01…FR-11, BR-01…BR-06 and NFR-01…07 from the CPE363 SRS/SDD. The UI follows the high-fidelity Figma wireframes (maroon `#7A1F2B`, gold `#E0A526`, Inter, 230px sidebar / 60px top bar, mobile bottom nav).

**Stack:** Next.js 14 (App Router, JavaScript) · React 18 · Supabase (Auth, PostgreSQL + RLS, Storage, Realtime) · plain CSS.

## 1. Set up Supabase (once)
1. *(Already applied to the CITUHireX_v.2.0 project — only needed for a fresh Supabase project.)* Open **Supabase → SQL Editor**, paste all of `supabase/schema.sql` and run it. It creates the tables, row-level security, triggers (notifications, activity log, business rules), RPCs, the private `documents` storage bucket, realtime and default settings.
2. **Authentication → Providers → Email:** for easy testing turn **off “Confirm email”** (otherwise users must click the emailed link before logging in).
3. Create the staff accounts: register them on `/register` (or add them under Authentication → Users), then in the SQL Editor:
   ```sql
   update public.users set role = 'coordinator' where email = 'coordinator@cit.edu';
   update public.users set role = 'admin'       where email = 'admin@cit.edu';
   ```
   Students and companies self-register; only an admin can change roles afterwards (User Accounts page).

## 2. Run locally
```bash
npm install
cp .env.example .env.local   # then set NEXT_PUBLIC_SUPABASE_ANON_KEY (Supabase → Project Settings → API → publishable/anon key)
npm run dev                  # http://localhost:3000
```
Deploying (e.g. Vercel): add the same two `NEXT_PUBLIC_SUPABASE_*` variables in the host’s settings.

## What’s inside
| Area | Routes |
|---|---|
| Landing | `/` public landing page (hero, how it works, four roles, featured postings, verification flow, FAQ, CTA, footer) — signed-in users are redirected to their dashboard |
| Auth | `/login` (invalid-credential and inactive-account states), `/register` (student / company → company starts **Pending**), `/403` Access Restricted |
| Student | `/student/dashboard`, `profile`, `documents` (upload/replace/delete, type + size validated from System Settings), `postings` (search + location filter), `postings/[id]`, `postings/[id]/apply` (BR-03/04/06 + resume-required errors), `applications` (tabs), `applications/[id]` (timeline + company remarks) |
| Company | `/company/dashboard`, `profile` (verification status), `postings` (tabs; locked until verified), `postings/new`, `postings/[id]/edit` (confirm-submit dialog), `applications` (filters), `applications/[id]` (review: status + remarks) |
| Coordinator | `/coordinator/dashboard`, `companies` + `[id]` (verify/reject, decision history), `postings` + `[id]` (approve/decline), `records` (Companies/Postings/Applications), `reports` (stats, bar charts, per-company summary) |
| Admin | `/admin/dashboard`, `users` (role/status dialog), `settings`, `activity` |
| Shared | `/messages` (conversations, reply, new-message dialog, realtime), `/notifications` (All/Unread, mark all read, deep links) |

Access control is enforced twice: `middleware.js` (role-prefixed routes → `/403`, inactive accounts signed out) and Postgres RLS + guard triggers (e.g. only verified companies can post, one application per posting, only coordinators decide postings).

## Notes
- No existing GitHub code was used as a base; this is a standalone project that can replace the repo contents.
- `.env.local` is git-ignored. Never commit a Supabase **service_role** key.
