# FlowSync — AI-Powered Project Management Tool

> CodeAlpha Full Stack Development Internship — Task 3 (Project Management Tool)

FlowSync is a collaborative, Trello/Asana-style project management tool built
with a modern full-stack architecture: drag-and-drop Kanban boards, Gantt and
calendar views, real-time collaboration, AI-assisted planning (priority
scoring, due-date suggestions, discussion summarization), and an analytics
dashboard (burndown, velocity, cycle time).

## ✨ Features

- **Auth** — JWT-based registration/login, auto-provisioned personal workspace
- **Workspaces → Projects → Boards → Lists → Tasks** hierarchy with role-based
  access (Owner / Admin / Member)
- **Kanban board** — drag-and-drop cards and columns (persisted via reordering API)
- **Gantt & Calendar views** — same task data, alternative timeline visualizations
- **Real-time collaboration** — Socket.io powered presence, live cursors, instant
  card-move sync, live comments
- **AI Assistant (heuristic-based, no API key required)**
  - Task priority scoring with human-readable reasoning
  - Smart due-date suggestions based on effort, dependencies, and team workload
  - Extractive summarization of task comment threads
- **Analytics dashboard** — burndown chart, team velocity, cycle time by
  priority, status/priority distribution, per-assignee workload
- **Notifications** — assignment, mentions, comments, AI suggestions
- **Cinematic UI** — dark theme, glassmorphism, Framer Motion animations,
  Three.js hero visualization on the landing page

## 🛠 Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion, @dnd-kit, Recharts, Three.js, Socket.io-client |
| Backend  | Node.js, Express, Prisma ORM, PostgreSQL, JWT, bcrypt, Socket.io |
| AI       | Pluggable local heuristic engine (`server/src/services/aiService.js`) — swappable for OpenAI/Gemini |

## 📁 Project Structure

```
CodeAlpha_FlowSync/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma      # Full data model
│   │   └── seed.js            # Demo data seeder
│   ├── src/
│   │   ├── controllers/       # Route handlers
│   │   ├── middleware/         # Auth + error handling
│   │   ├── routes/             # Express routers
│   │   ├── services/aiService.js  # AI heuristics engine
│   │   ├── sockets/             # Socket.io real-time logic
│   │   ├── utils/               # Prisma client, JWT helpers
│   │   ├── app.js
│   │   └── index.js             # Entry point
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── components/        # Board, analytics, notification components
    │   ├── context/AuthContext.jsx
    │   ├── pages/              # Landing, Login, Register, Dashboard, ProjectBoard
    │   ├── services/           # api.js, endpoints.js, socket.js
    │   ├── styles/index.css
    │   ├── App.jsx
    │   └── main.jsx
    ├── tailwind.config.js
    ├── vite.config.js
    └── package.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (local, Docker, or hosted — e.g. Railway, Supabase, Neon)

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit .env: set DATABASE_URL and JWT_SECRET

npx prisma migrate dev --name init
npm run seed     # optional: populate demo data
npm run dev      # starts on http://localhost:5000
```

Demo accounts (after seeding), password `password123`:
- alice@flowsync.dev (Owner)
- bob@flowsync.dev (Admin)
- carol@flowsync.dev (Member)

### 2. Frontend Setup

```bash
cd client
npm install
echo "VITE_API_URL=http://localhost:5000/api" > .env
npm run dev      # starts on http://localhost:5173
```

### 3. Open the app
Visit `http://localhost:5173`, register a new account or log in with a demo
account, and explore the dashboard.

## 🧠 AI Features — How They Work

All AI features run on **local heuristics** — no API key, no external calls,
fully demoable offline:

- **Priority scoring** (`GET /api/boards/:boardId/ai/prioritize`) — combines
  declared priority, due-date urgency, blocking dependencies, task age, and
  estimated effort into a 0–100 score with a plain-English explanation.
- **Due-date suggestion** (`GET /api/tasks/:taskId/ai/due-date-suggestion`) —
  estimates a realistic due date from estimated hours, dependency completion
  dates, and current team workload.
- **Discussion summarization** (`GET /api/tasks/:taskId/ai/summary`) — extractive
  summarizer that picks the most representative sentences from a task's comment
  thread.

The interface in `aiService.js` is intentionally decoupled so any function can
later be swapped for a real LLM call (OpenAI/Gemini/Claude) without touching
controllers or the frontend.

## 📡 Real-Time Architecture

Socket.io handles:
- **Presence** — who's currently viewing a board
- **Live cursors** — see teammates' cursor positions in real time
- **Instant sync** — card moves and comments broadcast to all connected clients
  without polling

## 📊 Database Schema

See `server/prisma/schema.prisma` for the full model. Core entities: `User`,
`Workspace`, `WorkspaceMember`, `Project`, `Board`, `TaskList`, `Task`,
`TaskAssignee`, `TaskDependency`, `Label`, `Comment`, `ActivityLog`,
`Notification`.

## 📦 Deployment Notes

- Backend: deploy to Railway/Render with a managed PostgreSQL instance; set
  `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` env vars; run
  `npx prisma migrate deploy` on release.
- Frontend: deploy to Vercel/Netlify; set `VITE_API_URL` to the deployed backend
  URL.

## 📄 License

Built for educational purposes as part of the CodeAlpha Full Stack Development
internship program (Task 3 — Project Management Tool).
