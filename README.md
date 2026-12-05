# Pflege Admin

A tour-planning app for a care service, built with Next.js 14 App Router, Supabase, and Tailwind CSS. The current app supports patient and staff records, absences, daily and weekly tour planning, print views, and an insurance estimate.

## Current project status

- **Patient and staff records** (`/patients`, `/staff`): maintain client and care-team details used by the planner.
- **Absences and tour planning** (`/absences`, `/tours`): plan and assign home visits, organize visits by day and week, and print tour sheets. Route optimization is not included.
- **Insurance calculator** (`/insurance-calculator`): estimate coverage and client costs using editable monthly benefit rates. It is an estimate, not legal or financial advice, and does not model every German care-insurance benefit.

The app is not a complete electronic health record or a guarantee of GDPR compliance. Review operational, privacy, and legal requirements before using it with real care data. The database schema may retain tables and policies for features that are no longer exposed in the app; review Supabase RLS policies separately.

## Supabase setup

The existing project dashboard is at [supabase.com/dashboard/project/uruhhesynlheyyfithlp](https://supabase.com/dashboard/project/uruhhesynlheyyfithlp). Its primary database is configured in Frankfurt (`eu-central-1`). Verify the project and region before deploying or entering real data.

For a **new Supabase project**:

1. Create a project in an EU region appropriate for your data residency requirements.
2. Review and apply [`supabase/schema.sql`](./supabase/schema.sql) and, if needed, [`supabase/client_schedule.sql`](./supabase/client_schedule.sql). The schema includes legacy modules as well as current planner tables; inspect its RLS policies before applying it.
3. Enable Email authentication.
4. Add the first user from **Authentication → Users**. The database trigger creates a corresponding `profiles` record.
5. Copy the project URL and API keys from **Project Settings → API** into `.env.local` as described below.

Do not rerun the entire schema on an already-initialized project: policy and other DDL statements may already exist. Back up the database and use deliberate migrations when changing an existing deployment.

## Local development

Install dependencies and create `.env.local`:

```bash
npm install
```

Add these values to `.env.local`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase client authentication |

There is no service-role key or third-party integration required for the current planner. Never commit `.env.local` or provider credentials.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with a user created in the Supabase project.

Other useful commands:

```bash
npm run build
npm start
```

## Running the planner

For a single user, follow [`LOCAL-SETUP.md`](./LOCAL-SETUP.md) to run the app on their computer, bound to localhost. For a remotely accessible deployment, follow [`DEPLOY.md`](./DEPLOY.md); Vercel functions are configured for Frankfurt (`fra1`).

## Access control and known gaps

- Protected application routes require a signed-in Supabase user. **Current RLS policies generally grant the same staff-level access to every authenticated user; `admin` and `nurse` roles are not yet enforced separately.** Do not enable unrestricted public sign-up. Create and manage accounts deliberately until role-based access is implemented.
- Only the routes linked from the current app are in scope. Removing a page or API route does not remove old database tables, policies, or server-side code; review these separately before production use.
- There is no route optimization, emergency button, or public marketing site.
- The insurance calculator covers only the inputs and benefits implemented in the app. Verify rates and calculation assumptions with qualified sources before relying on estimates.
- Privacy and retention procedures require operational decisions and legal review; the app does not currently enforce a 90-day audit-log retention period.
- The project currently uses Next.js 14.2.35. Review framework support and security updates before production use, and plan a tested upgrade as needed.

## Supabase Security Advisor

An older Security Advisor screenshot from 2026-10-07 showed **0 errors and 6 warnings**:

1. The `vector` extension is installed in the `public` schema.
2. Two permissive-policy warnings on `public.booking_requests`: the anonymous insert policy intentionally allows public submissions; the authenticated staff policy allows any signed-in user to manage requests.
3. Signed-in users can execute the `SECURITY DEFINER` functions `generate_daily_reminders(date)` and `match_document_chunks(vector, int)`.
4. Leaked Password Protection is disabled in Supabase Auth.

That screenshot predates the current app scope and does not describe the current database state. Recheck the live project; review legacy policies and functions, and enable leaked-password protection in Supabase Auth.
