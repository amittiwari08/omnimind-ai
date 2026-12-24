# 🧠 OmniMind AI

Give it a goal, and OmniMind AI turns it into a clear, step-by-step plan. An LLM writes the plan, the API checks it, and only plans that pass are saved.

> **Status:** in active development. Task creation and planning work today. Model selection, execution and verification are next.

## ✨ What works now

- **AI planning:** `gpt-oss-20b` on Groq breaks a goal into ordered steps, using a strict JSON schema
- **Plan checks:** every AI plan needs a valid summary, 1 to 15 steps and correct numbering before it is saved
- **Rule-based planning:** built-in templates for website, coding, research, image and general tasks, with no API key needed
- **Version history:** planning a task again saves a new version and keeps the old ones
- **Web dashboard:** create tasks, generate plans and view them in the browser

## 🏗️ How it works

```mermaid
flowchart LR
    A[Your goal] --> B[Next.js dashboard]
    B --> C[NestJS API]
    C --> D[AI planner on Groq]
    C --> E[Rule-based planner]
    D --> F{Plan check}
    F -- passed --> G[(PostgreSQL)]
    F -- failed --> H[Error with reasons]
    E --> G
```

## 🛠️ Tech stack

| Part | Built with |
|---|---|
| Web | Next.js, React, TypeScript, Tailwind CSS |
| API | NestJS, TypeScript |
| Database | PostgreSQL, Prisma |
| AI | Groq SDK |
| Tests | Vitest |

## 🚀 Run it

You need Node.js, a PostgreSQL database and, for AI planning, a [Groq API key](https://console.groq.com/keys).

**1. API**

Create `api/.env`:

```env
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/omnimind
GROQ_API_KEY=your-key
```

Then run:

```bash
cd api
npm install
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run start:dev
```

The API runs on http://localhost:3001.

**2. Web**, in a second terminal

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000. To use a different API address, set `NEXT_PUBLIC_API_URL`.

## 🔌 API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List tasks |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks/:id/plan` | Create a rule-based plan |
| POST | `/api/tasks/:id/ai-plan` | Create an AI plan |
| GET | `/api/tasks/:id/plan` | Get the latest plan |

## 🗺️ Roadmap

- [x] Task storage and planning
- [x] AI plans with checks
- [ ] Model selection
- [ ] Step execution
- [ ] Result verification
