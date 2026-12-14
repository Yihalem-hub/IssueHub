# IssueHub

A university issue-reporting platform. Students report problems to the right department and track replies; staff triage, respond and resolve them from a dashboard. Optional AI features are powered by Claude.

## Features

**Students**
- Register with a student ID (`s0000001234`) and sign in (JWT sessions that survive a page refresh)
- Report an issue to any of 16 departments, optionally **anonymously**
- **Suggest with AI**: describe the problem in your own words; the assistant suggests the department, a title, a priority and any missing details
- **My reports**: track status (Pending → In Progress → Resolved / Rejected) and read staff replies
- **Help assistant**: a chat bubble that answers questions about where and how to report

**Admins**
- Dashboard with status counts, tabs, department filter and search
- Change status, priority or department; reply to the student; delete reports
- **Summarise & draft reply** (AI) for any report
- **AI briefing**: recurring themes and urgent items across all open reports
- Anonymous reports never reveal the student to staff

## Setup

Requires Node.js 18.18+ and a MongoDB database (MongoDB Atlas or local).

```bash
npm run install-all                      # installs root, backend and frontend
cp backend/.env.example backend/.env     # then fill in MONGO_URI and JWT_SECRET
npm run create-admin -- admin "a-strong-password" "Admin Name"
npm run dev                              # API on :5000, web app on :3000
```

Open http://localhost:3000. Students create their own accounts on the sign-up page; admin accounts can only be created with `create-admin`.

### Enabling AI (optional)

Put an Anthropic API key in `backend/.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Without a key the app works normally and the AI buttons are hidden. The default model is `claude-opus-5-5`; override it with `ANTHROPIC_MODEL`.

## Production

```bash
npm run build    # builds the React app into frontend/build
npm start        # the API server also serves the built app on PORT (default 5000)
```

Set `CLIENT_ORIGIN` if the frontend is hosted on a different origin than the API, and `REACT_APP_API_URL` at build time to point the frontend at it.

## Deploying to Vercel

`vercel.json` builds the React app as static files and runs the API as a serverless function (`api/index.js`).

1. In MongoDB Atlas, go to Network Access and allow `0.0.0.0/0` (Vercel has no fixed IP addresses).
2. In the Vercel project settings, set the environment variables `MONGO_URI`, `JWT_SECRET`, and optionally `ANTHROPIC_API_KEY`.
3. Deploy with `npx vercel --prod`, or connect the GitHub repo in the Vercel dashboard.

## Project layout

```
api/index.js              Vercel serverless entry (wraps backend/app.js)
backend/
  app.js                  Express app
  server.js               local server (npm start / npm run dev)
  config/departments.js   single list of departments, statuses, priorities
  models/                 User, Issue
  routes/                 auth, issues, ai
  services/ai.js          Claude integration (triage, admin assist, briefing, chat)
  scripts/                create-admin, legacy data migration (runs on startup)
frontend/src/
  api.js                  fetch wrapper + streaming chat client
  context/AuthContext.js  login state
  components/             pages and UI
```

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | signed in |
| GET | `/api/departments`, `/api/health`, `/api/ai/status` | public |
| POST | `/api/issues` · GET `/api/issues/mine` · GET `/api/issues/:id` | student (own reports) |
| GET | `/api/issues` (`?department=&status=&priority=&q=`), `/api/issues/stats` | admin |
| PATCH / DELETE | `/api/issues/:id` · POST `/api/issues/:id/responses` | admin |
| POST | `/api/ai/triage`, `/api/ai/chat` (SSE stream) | signed in |
| POST | `/api/ai/issues/:id/assist`, `/api/ai/insights` | admin |
