# Mairi Kopi — Command Center

A personal legal-practice dashboard for Mairi Kopi. Night-mode theme with `#1b88ff` accents. Static site — no build step, no backend; all data lives in the browser's localStorage.

## Features
- **PIN security wall** — 4-digit PIN gate (default `0000`), changeable in Settings
- **Dashboard** — live stats, case status / practice area / weekly activity charts, upcoming court dates, today's agenda
- **Cases** — full case management with court dates, due filters (this week / next week / this month / next month / overdue), search, and a **Record Outcome** flow that logs results and rolls the case to its next action step
- **Next Action Queue** — every case's next step in one prioritised list
- **Court Diary** — every court date, deadline and meeting in one chronological view
- **Meetings & Tasks** — urgent-flagged tasks, meeting scheduler
- **Time & Billing** — time entries per case, billable value at your hourly rate (PGK)
- **Weekly Reports** — automatic reminder every week until the report is filed, auto-generated week summary, full archive
- **Backup** — export / import all data as JSON in Settings

## Run locally
```
node serve.js
```
→ http://localhost:5173

## Deploy
Static hosting (Vercel). Pushes to `main` auto-deploy.
