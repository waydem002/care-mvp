# Data protection checklist before the pilot (not legal advice)

The planner stores client names, addresses and care routines (health-related data, a special category under Art. 9 GDPR) and staff data.
Please go through this list with the company's data protection officer or a data protection lawyer.

## If the planner runs on his own computer (LocalSetup)
- [ ] Vercel contract not needed. Supabase agreement still needed.
- [ ] Computer protected: password, disk encryption, screen lock; `.env.local` only on that computer.

## Contracts and location (Vercel option)
- [ ] Vercel **Pro** plan (Hobby is for non-commercial use; the DPA covers Pro/Enterprise).
- [ ] Data processing agreements (Art. 28 GDPR / AVV) accepted or signed with **Supabase** and **Vercel**; copies filed.
- [ ] Supabase project region: Frankfurt (eu-central-1). Vercel functions region: fra1 (set in `vercel.json`).
- [ ] Transfers to the US (Vercel is DPF-certified and uses Standard Contractual Clauses; Supabase uses SCCs): written down in the records.
- [ ] Plan B written down in case the EU-US Data Privacy Framework is invalidated (SCCs + transfer assessment, or moving off US providers).

## Accounts and access (Supabase → Authentication)
- [ ] **Disable public sign-ups.** Otherwise anyone who registers can read every client record, because the database rules let any signed-in user read.
- [ ] Turn on leaked-password protection; strong passwords; MFA where possible.
- [ ] One personal login per person who uses the planner; remove logins of people who leave.

## Documentation inside the company
- [ ] Record of processing activities (Art. 30).
- [ ] Technical and organisational measures (Art. 32): access control, backups, logging.
- [ ] Data protection impact assessment needed? (health data) and is a data protection officer required? Ask the DPO / lawyer.
- [ ] Privacy notice for clients; staff informed about the planner.
- [ ] Confidentiality duties for people with access to client data (professional secrecy rules for care staff, e.g. § 203 StGB, apply to outside service providers too: ask the lawyer).
- [ ] Process for data subject requests, deletion and data breaches (72-hour notice).

## Scope
- [x] The current app no longer exposes the reminder, booking, document-search, or cron pages/routes.
- [ ] Removing app pages/routes does not remove legacy database tables, RLS policies, or server-side code. Review and restrict these separately; confirm no public policies or unused integrations can process data.
- [ ] No phone numbers or birth dates loaded into the planner unless needed.
- [ ] Set and implement an audit-log retention period with the data protection officer; the app does not currently enforce a 90-day retention period.
