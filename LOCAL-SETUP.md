# Running the tour planner on your friend's computer (no Vercel)

The planner runs on his computer. The data stays in your Supabase project in Frankfurt (EU).
Nothing is published on the internet, and no other web host is involved.

## One-time setup (about 20 minutes)
1. Install **Node.js LTS** from nodejs.org (accept the defaults). Restart the computer.
2. Unzip the project to a folder, e.g. `C:\Planner`.
3. In that folder, create a file named `.env.local` (copy `.env.example`) and fill in the two values from
   Supabase → Project settings → API: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   Nothing else is needed. Do **not** copy the service-role key onto his computer.
4. Double-click **`start-planner.bat`** (Mac: `start-planner.command`).
   The first start installs and builds the planner (a few minutes). Then the browser opens at http://localhost:3000.
5. Log in with his own account (Supabase → Authentication → Users → Add user).

## Every day
Double-click `start-planner.bat`. Keep the black window open while working; close it when finished.
The planner is only reachable from this computer (`127.0.0.1`).

## Updating to a new version
1. Close the planner. Unzip the new version into a **new** folder.
2. Copy the `.env.local` file from the old folder into the new one.
3. Start the new folder with `start-planner.bat`.

## Protecting the data on his computer
- Windows login with a password; disk encryption turned on (BitLocker / Mac FileVault); screen lock.
- Only he has the `.env.local` file; do not email it.
- The planner has no backup of its own: in Supabase use a plan with daily backups, or export regularly.
- If he later needs it on a second computer, tell me. Running it on one office computer that others can open
  is possible but needs a few more safeguards.

## Data protection
With this setup Vercel is not involved. You still need: the Supabase data processing agreement, public sign-ups
switched off, and the company's usual documents. See `PRIVACY-CHECKLIST.md`.
