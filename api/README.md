# OmniMind API

NestJS service that plans, runs and verifies tasks. Setup, settings and endpoints are in the [main README](../README.md).

| Folder | What is in it |
|---|---|
| `src/tasks` | Tasks, plan versions, attempts and results |
| `src/planner` | AI planner, templates and plan checks |
| `src/models` | Model list and selection |
| `src/execution` | Background runs, step prompts and retries |
| `src/verification` | Rule checks and AI review |
| `src/provider-adapters` | Groq client and its errors |
| `test` | End-to-end tests with a fake Groq server |

After changing `prisma/schema.prisma`, create a migration with `npx prisma migrate dev --config prisma7.config.ts` and commit the generated client.
