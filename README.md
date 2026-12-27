# 🧠 OmniMind AI

Give it a goal, and OmniMind AI plans the work, runs each step on a fitting model, and has a second model review every result before it counts as done.

## ✨ What it does

- **AI planning:** a goal becomes 1 to 15 ordered steps, held to a strict JSON schema and checked before saving
- **Template planning:** built-in plans for website, coding, research, image and general tasks, with no API key needed
- **Model selection:** the type of a step decides which Groq model tries it first
- **Step execution:** steps run in order in the background, and each one builds on the earlier results
- **Result verification:** quick rule checks first, then a review by a different model with a score and findings
- **Retries with feedback:** a rejected step gets up to three tries per run, each on the next model and with the reviewer's findings
- **Stop and continue:** stop a run at any time, and continue later without repeating finished steps
- **Full history:** every plan version and every attempt is kept, and a finished result downloads as Markdown

> **What it cannot do:** the models only write text. OmniMind does not run code, browse the web or create images. An image task gives you instructions and prompts, and a research task uses only what the model knows. A passed review is a second opinion, not proof.

## 🏗️ How it works

```mermaid
flowchart LR
    A[Your goal] --> B[Planner]
    B --> C{Plan check}
    C -- passed --> D[Next step]
    C -- failed --> X[Error with reasons]
    D --> E[Pick a model]
    E --> F[Run the step]
    F --> G{Rule checks and review}
    G -- rejected --> E
    G -- passed --> H{More steps?}
    H -- yes --> D
    H -- no --> I[Finished result]
```

If a step fails three tries in a row, the run stops there and tells you why.

## 🛠️ Tech stack

| Part | Built with |
|---|---|
| Web | Next.js, React, TypeScript, Tailwind CSS |
| API | NestJS, TypeScript |
| Database | PostgreSQL, Prisma |
| AI | Groq SDK |
| Tests | Vitest |

## 🚀 Run it

You need Node.js 22, a PostgreSQL database and, for everything except template plans, a [Groq API key](https://console.groq.com/keys).

**1. API**

```bash
docker compose up -d        # or use your own PostgreSQL
cd api
cp .env.example .env        # then add your GROQ_API_KEY
npm install
npm run db:generate
npm run db:migrate
npm run start:dev
```

The API runs on http://localhost:3001.

**2. Web**, in a second terminal

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000. To use a different API address, set `NEXT_PUBLIC_API_URL` (see `web/.env.example`).

### Settings in `api/.env`

| Name | What it does |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `GROQ_API_KEY` | Needed for AI plans, execution and review |
| `PORT` | API port, 3001 by default |
| `WEB_ORIGIN` | Addresses the web app is served from, separated by commas |
| `DISABLED_MODELS` | Model ids that must not be used, separated by commas |

### Before you put it online

The API has no login and no request limits, so anyone who can reach it can read your tasks and use up your Groq quota. Run one API process only: runs live in its memory.

## 🔌 API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List tasks (`status`, `taskType`, `search`, `limit`, `offset`) |
| GET | `/api/tasks/:id` | Get one task |
| DELETE | `/api/tasks/:id` | Delete a task with its plans |
| POST | `/api/tasks/:id/plan` | Create a template plan |
| POST | `/api/tasks/:id/ai-plan` | Create an AI plan |
| GET | `/api/tasks/:id/plan` | Get the latest plan |
| GET | `/api/tasks/:id/plans` | List plan versions |
| GET | `/api/tasks/:id/plans/:version` | Get one version |
| POST | `/api/tasks/:id/execute` | Run or continue the latest plan |
| POST | `/api/tasks/:id/cancel` | Stop a run |
| GET | `/api/tasks/:id/steps/:stepId/attempts` | Attempts and review findings |
| GET | `/api/tasks/:id/result` | Finished result as Markdown |
| GET | `/api/models` | Models and what they are used for |
| GET | `/api/health` | API, database and AI status |

## 🧪 Tests

```bash
cd api && npm test          # unit tests
cd api && npm run test:e2e  # whole flow, needs PostgreSQL but no API key
cd web && npm test
```

The end-to-end tests use the database in `DATABASE_URL` and close any run that is active there, so do not point them at a live one.

## 🗺️ Roadmap

- [x] Task storage and planning
- [x] AI plans with checks
- [x] Model selection
- [x] Step execution
- [x] Result verification
- [ ] Login and request limits
- [ ] Tools for steps, such as web search and running code
