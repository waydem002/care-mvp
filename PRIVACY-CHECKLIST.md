# Data protection checklist before the pilot (not legal advice)

The planner stores client names, addresses and care routines (health-related data, a special category under Art. 9 GDPR) and staff data.
Please go through this list with the company's data protection officer or a data protection lawyer.

## Contracts and location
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

## Keep off during the pilot
- [ ] `OPENAI_API_KEY` empty (document search would send text to OpenAI in the US).
- [ ] WhatsApp keys empty (messages go through Meta).
- [ ] No phone numbers or birth dates loaded into the planner unless needed.
- [ ] The public booking form `/book` has a privacy notice and consent text before it is used.
