# Compass — Goal & Task Planner

A MEN-stack app (**M**ongoDB, **E**xpress, **N**ode) with a plain **HTML/CSS/JavaScript** frontend
(no React, no build step) and automatic **email reminders** for tasks that are due or about to be due.

## Components

1. **Auth** — register/login with JWT, password hashing (bcrypt)
2. **Tasks** — CRUD, status board (Backlog / In progress / Done), priority filter, **subtask checklists**
3. **Notes** — CRUD, pinning
4. **Dashboard** — live stats: totals, completion rate, overdue count, priority breakdown, recent tasks
5. **Email reminders** — a background job periodically checks tasks and emails the task owner once when
   a task is about to be due, and again if it becomes overdue (see below)
6. **Calendar** — month grid of tasks by due date, click a day to add a task or see what's already there
7. **Search** — global search bar in the nav, queries tasks and notes together (`search.html`)

### Subtasks
Every task can carry a checklist. Click "add checklist" / "☑ x/y subtasks" on a task card to expand it, add
steps, check them off, or remove them. Backed by `POST/PATCH/DELETE /api/tasks/:id/subtasks[/:subId]`.

### Email reminders
A `node-cron` job (started in `server.js`) runs on a schedule (default every 10 minutes, configurable via
`REMINDER_CRON`) and:

- Finds tasks that are **not done** and have a `dueDate` (a full date **and time**, not just a day).
- If a task's due date/time is within `REMINDER_WINDOW_HOURS` (default `24`) and no reminder has been sent
  yet, it emails the task's owner a "due soon" reminder.
- If a task's due date/time has already passed and only a "due soon" email (or none) was sent, it emails
  the owner an "overdue" notice — this compares the exact due timestamp to the current time, so a task due
  at 2:30 PM won't be marked overdue at 2:00 PM just because it's "today".
- Each stage (`dueSoon` / `overdue`) is only emailed once per task, tracked on the task itself
  (`reminderStage`). Editing a task's due date or status resets this, so it can be re-evaluated.
- The 10-minute default check interval controls how much lag there can be between a task's exact due time
  and the email going out (worst case, just under one interval). Lower `REMINDER_CRON` further (e.g. every
  minute, `* * * * *`) for near-instant timing at the cost of more frequent checks.

If SMTP isn't configured (or `EMAIL_REMINDERS_ENABLED=false`), the job simply logs a warning and skips
sending — every other feature keeps working normally.

## Stack

- Backend: Node.js, Express, Mongoose (MongoDB), JWT auth, bcryptjs
- Email: `nodemailer` (SMTP) + `node-cron` (scheduling)
- Frontend: static HTML/CSS/vanilla JS, served by Express (`express.static`) — no build step, no React

## Project structure

```
taskmind/
  backend/
    config/db.js
    controllers/        # auth, tasks, notes, search
    middleware/authMiddleware.js
    models/              # User, Task, Note
    routes/               # auth, tasks, notes, search
    services/
      reminderService.js  # cron job: finds due/overdue tasks, sends emails
    utils/
      mailer.js            # nodemailer transport + sendMail helper
    server.js
    package.json
    .env.example
  frontend/
    index.html            # login / register
    dashboard.html
    tasks.html
    calendar.html
    notes.html
    search.html
    css/style.css
    js/                   # api.js, nav.js, auth.js, dashboard.js, tasks.js, calendar.js, notes.js, search.js
```

## Setup

### 1. Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod` or a free MongoDB Atlas cluster)
- SMTP credentials to send email (e.g. Gmail with an app password, SendGrid, Mailgun, etc.) — optional,
  but required for reminder emails to actually go out

### 2. Backend

```bash
cd backend
cp .env.example .env
# edit .env and fill in MONGO_URI, JWT_SECRET, and the SMTP_* values
npm install
npm start          # or: npm run dev  (nodemon)
```

The server starts on `http://localhost:5000` and also serves the frontend, so **one URL runs the whole app** — no separate frontend server needed.

### 3. Environment variables (`backend/.env`)

| Variable | Description |
|---|---|
| `PORT` | Port for the Express server (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_ORIGIN` | Frontend origin, used for CORS reference |
| `EMAIL_REMINDERS_ENABLED` | `true`/`false` — master switch for reminder emails |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP server port (e.g. `587`) |
| `SMTP_SECURE` | `true` for port `465`, otherwise `false` |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password / app password |
| `SMTP_FROM_NAME` | Display name on outgoing reminder emails |
| `SMTP_FROM_EMAIL` | From address on outgoing reminder emails |
| `REMINDER_CRON` | Cron expression for how often to check tasks (default every 10 min) |
| `REMINDER_WINDOW_HOURS` | How many hours ahead of the due date counts as "about to be due" |

If SMTP isn't configured, every other feature (auth, tasks, notes, dashboard, calendar, search) still
works — only reminder emails are skipped, with a warning logged on the server.

### 4. Using the app

1. Open `http://localhost:5000`
2. Create an account (your email is used for reminders)
3. Add tasks with a due date
4. Sit back — Compass emails you when a task is coming due, and again if it slips past due
5. Check **Dashboard** for a live view of progress

## API overview

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account |
| POST | `/api/auth/login` | – | Log in |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/tasks` | ✓ | List tasks (`?status=`, `?priority=`) |
| POST | `/api/tasks` | ✓ | Create task |
| PUT | `/api/tasks/:id` | ✓ | Update task |
| DELETE | `/api/tasks/:id` | ✓ | Delete task |
| GET | `/api/tasks/stats` | ✓ | Dashboard stats |
| POST | `/api/tasks/:id/subtasks` | ✓ | Add a subtask to a task |
| PATCH | `/api/tasks/:id/subtasks/:subId` | ✓ | Toggle/set a subtask's done state |
| DELETE | `/api/tasks/:id/subtasks/:subId` | ✓ | Remove a subtask |
| GET | `/api/notes` | ✓ | List notes |
| POST | `/api/notes` | ✓ | Create note |
| PUT | `/api/notes/:id` | ✓ | Update note / toggle pin |
| DELETE | `/api/notes/:id` | ✓ | Delete note |
| GET | `/api/search?q=` | ✓ | Search tasks and notes by keyword |

Reminder emails are not an API route — they're sent by a background job (`services/reminderService.js`)
started automatically when the server boots.

## Notes

- All API routes except auth require a `Authorization: Bearer <token>` header; the frontend
  handles this automatically via `js/api.js` and stores the token in `localStorage`.
- Design: "compass/atlas" theme — ink navy, parchment, brass and teal accents, Fraunces + Inter + IBM Plex Mono.
