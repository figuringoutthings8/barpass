# BarPassport

A personal job-search workspace exclusively for **bartender, mixologist, head bartender, and bar management** roles with visa sponsorship and employer relocation support across 10 target markets: Ireland, the United Kingdom, New Zealand, Australia, Switzerland, Spain, the Netherlands, Finland, Norway, and Sweden.

The app puts sponsorship evidence ahead of job volume. It distinguishes a role that explicitly offers sponsorship from an employer that appears on a sponsor register, and it never treats relocation as employer-paid unless the source says so.

## What is included

- **Priority markets:** Ireland, the United Kingdom, New Zealand, Australia and Switzerland are ranked first.
- **Strict Bartending focus:** General hospitality roles (chefs, kitchen hands, housekeepers, waitstaff) are filtered out so every lead is bar-focused.
- **Daily job feed:** public listings from ApplyWave, SmartRecruiters, and verified curated register sources.
- **Evidence levels:** explicit sponsorship, employer sponsor signal, sponsorship not stated, and existing work rights required.
- **Relocation evidence:** explicit support is separated from costs that still need confirmation.
- **Application tracker:** list and drag-and-drop board views, follow-up dates, notes, contacts, offer terms and CSV export.
- **Employer radar:** register-backed employers (UK Home Office Licensed Sponsors, Irish DETE, NZ Accredited Employers, AU Approved Sponsors) and a researched watchlist.
- **Search desk:** targeted searches across local job boards for all 10 markets.
- **Visa desk:** official government links, practical route summaries, and an employer-paid cost checklist for Ireland, UK, NZ, Australia, Switzerland, Spain, Netherlands, Finland, Norway, and Sweden.
- **Safety centre:** scam-pattern checker, employer verification checklist and recruiter email template.
- **Local profile and backups:** all personal data stays in the browser and can be exported or imported as JSON.

## Stack and architecture

- React 19, TypeScript and Vite
- React Router with hash routing, so deep links work on GitHub Pages
- Custom responsive interface with Lucide icons
- Python standard-library data refresher
- GitHub Actions for daily refreshes, builds and deployment
- Browser localStorage for saved jobs, applications, profile and cost checklists

This is a static fullstack workflow: the frontend is hosted as static files, while GitHub Actions provides the scheduled data pipeline and build backend. No database, account system or paid API key is required.

## Run locally

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

Refresh the job feed manually:

```bash
python3 scripts/refresh_jobs.py
```

## Deploy to GitHub Pages

1. Create a GitHub repository for this project.
2. Push the code to the `main` branch.
3. In the repository, open **Settings → Pages**.
4. Set **Source** to **GitHub Actions**.
5. Push a commit or run the **Build and deploy to GitHub Pages** workflow manually.

The Vite base path is relative, so the app works at both `https://username.github.io/barpassport/` and custom domains. Hash routing avoids server rewrite requirements.

The **Refresh jobs and deploy** workflow runs every day at 05:23 UTC. It refreshes `src/data/jobs.json`, commits changes when needed, rebuilds the app and deploys the result. If a public source is unavailable, the refresher retains the last good snapshot rather than emptying the feed.

### Recommended hosting

**GitHub Pages is the best fit for this personal app.** It is free, the project already lives on GitHub, and the included workflows handle builds and daily data updates.

## Evidence policy

### Sponsorship stated

The posting explicitly mentions visa or work-permit sponsorship. The exact route, eligibility and costs still need written confirmation.

### Employer sponsor signal

The employer appears in a relevant public register or labour-agreement source (e.g. UK Home Office Sponsor Register, Irish DETE, NZ Accredited Employers, AU 482 Approved Business Sponsors / DAMA).

### Sponsorship not stated

The role comes from an official employer feed, but the posting does not promise sponsorship. These roles appear in the separate **Discovery** view.

### Existing work rights required

The posting says the applicant must already have work rights. These leads are excluded from match views and remain visible only in **All leads** for transparency.

### Relocation

Relocation is marked as stated only when the source mentions a relocation package, flights, accommodation or equivalent support. “Accommodation provided” still requires clarification: it may describe seasonal staff housing rather than full relocation coverage.

## Data sources

- [Ireland DETE Employment Permits](https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/)
- [UK Home Office Licensed Sponsor Register](https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers)
- [Immigration New Zealand accredited employers](https://www.immigration.govt.nz/work/requirements-for-work-visas/approved-employers/accredited-employer-list/)
- [Australian Home Affairs sponsor checks](https://www.homeaffairs.gov.au/working-in-australia/sponsoring-workers/checking-your-sponsor)
- [ApplyWave](https://applywave.app/visa-sponsorship-jobs)
- [SmartRecruiters](https://www.smartrecruiters.com/)
- [LinkedIn / Indeed / Reed / Caterer.com public bar postings]

## Privacy

No account is created. No CV, passport, payment information or profile data is uploaded. The only network requests made by the app are the public job-source links you choose to open. The scheduled refresher sends no personal data to any source.
