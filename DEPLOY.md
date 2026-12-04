# Putting the planner online for the pilot (Vercel + Supabase)

Do this once. Plan about 45 minutes. Nothing here changes your data.

## 0. Before real client data goes online (data protection)
This app stores health-related client data and staff data. Do these first; see `PRIVACY-CHECKLIST.md`.
- Use a **Vercel Pro** team, not Hobby. Hobby is limited to non-commercial personal use, and Vercel's data processing addendum covers Pro and Enterprise customers.
- Keep the Supabase project in **Frankfurt (eu-central-1)**. `vercel.json` already sets the functions region to `fra1`.
- Accept/sign the data processing agreements with **Supabase** and **Vercel** and keep a copy.

## 1. Put the code on GitHub
1. Create a free GitHub account if needed, then a **private** repository, e.g. `care-planner`.
2. In the project folder (not the zip) run: `git init`, `git add .`, `git commit -m "pilot"`, then the three commands GitHub shows (`git remote add origin …`, `git branch -M main`, `git push -u origin main`).
3. `.env.local` is in `.gitignore`, so your keys are NOT uploaded. Check that the file does not appear on GitHub.

## 2. Create the project on Vercel
1. vercel.com → sign in with GitHub → **Add New → Project** → pick the repository.
2. Framework: Next.js (detected automatically). Do not change the build settings.
3. Under **Environment Variables** add the same values as in your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`  (secret — never share)
   - `CRON_SECRET`  (any long random text)
   - optional: `OPENAI_API_KEY`, WhatsApp keys (leave empty for the pilot)
4. Click **Deploy**.

## 3. Tell Supabase about the new web address
Supabase → Authentication → URL Configuration:
- **Site URL**: the Vercel address (e.g. `https://care-planner.vercel.app`)
- Add the same address under **Redirect URLs**.

## 4. Login for your friend
Supabase → Authentication → Users → **Add user** (email + password). He logs in on the Vercel address.
Do not give him your own login.

## 5. About the cron lines
`vercel.json` contains reminder jobs (every 5 and 15 minutes). They are not needed for tour planning. If a deploy complains about them, delete the `crons` block from `vercel.json` (keep `"regions": ["fra1"]`), commit, and push again.

## 6. Pilot rules
- The online site and your local copy use the **same database**. Anything changed locally is real.
- Keep the Word plan running in parallel during the pilot.
- Real client names are stored here: check the data-processing agreements (AVV) with Supabase and Vercel, and that the Supabase project stays in Frankfurt (eu-central-1).
- Back up before big changes: Supabase → Database → Backups.
