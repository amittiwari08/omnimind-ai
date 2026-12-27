import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { FakeGroq } from './fake-groq.js';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

describe('API (e2e)', () => {
  const groq = new FakeGroq();
  const created: string[] = [];
  let app: INestApplication<App>;

  async function startApp() {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  }

  const http = () => request(app.getHttpServer());

  async function createTask(body: object = { input: 'Plan a small cafe' }) {
    const { body: task } = await http()
      .post('/api/tasks')
      .send(body)
      .expect(201);
    created.push(task.id);
    return task;
  }

  async function plannedTask() {
    const task = await createTask();
    await http().post(`/api/tasks/${task.id}/ai-plan`).expect(201);
    return task.id as string;
  }

  async function waitFor(id: string, status: string) {
    await vi.waitFor(
      async () => {
        const { body } = await http().get(`/api/tasks/${id}`);
        expect(body.status).toBe(status);
      },
      { timeout: 5000, interval: 25 },
    );
    return (await http().get(`/api/tasks/${id}/plan`)).body;
  }

  beforeAll(async () => {
    vi.stubEnv('GROQ_BASE_URL', await groq.start());
    vi.stubEnv('GROQ_API_KEY', 'test');
    vi.stubEnv('DISABLED_MODELS', '');
    await startApp();
  });

  beforeEach(() => groq.reset());

  afterAll(async () => {
    await app
      .get(PrismaService)
      .task.deleteMany({ where: { id: { in: created } } });
    await app.close();
    await groq.stop();
    vi.unstubAllEnvs();
  });

  it('reports its health', async () => {
    const { body } = await http().get('/api/health').expect(200);
    expect(body).toMatchObject({ status: 'ok', aiConfigured: true });
  });

  it('validates tasks and ids', async () => {
    await http().post('/api/tasks').send({ input: '' }).expect(400);
    await http().get('/api/tasks/not-an-id').expect(400);
    await http().get(`/api/tasks/${MISSING_ID}`).expect(404);
    await http().get('/api/tasks?limit=0').expect(400);
  });

  it('filters tasks', async () => {
    const word = `cafe-${Date.now()}`;
    const task = await createTask({ input: `A ${word}`, taskType: 'website' });
    const find = async (query: string) =>
      (await http().get(`/api/tasks?search=${word}&${query}`)).body;

    expect(await find('taskType=website&status=pending')).toMatchObject([
      { id: task.id },
    ]);
    expect(await find('taskType=coding')).toEqual([]);
    expect(await find('offset=1')).toEqual([]);
  });

  it('keeps every plan version, also when two are made at once', async () => {
    const { id } = await createTask();
    await Promise.all([
      http().post(`/api/tasks/${id}/plan`).expect(201),
      http().post(`/api/tasks/${id}/plan`).expect(201),
      http().post(`/api/tasks/${id}/ai-plan`).expect(201),
    ]);

    const { body } = await http().get(`/api/tasks/${id}/plans`).expect(200);
    expect(body.map((plan: { version: number }) => plan.version)).toEqual([
      3, 2, 1,
    ]);
    await http().get(`/api/tasks/${id}/plans/1`).expect(200);
    await http().get(`/api/tasks/${id}/plans/9`).expect(404);
  });

  it('runs a plan, reviews every step and returns the result', async () => {
    const id = await plannedTask();
    groq.reset();

    const { body: started } = await http()
      .post(`/api/tasks/${id}/execute`)
      .expect(202);
    expect(started.status).toBe('running');

    const plan = await waitFor(id, 'completed');
    expect(plan.status).toBe('completed');
    expect(plan.steps).toMatchObject([
      { status: 'completed', model: 'openai/gpt-oss-120b' },
      { status: 'completed', model: 'openai/gpt-oss-120b' },
    ]);
    expect(groq.calls.map((call) => call.kind)).toEqual([
      'step',
      'review',
      'step',
      'review',
    ]);
    expect(groq.calls[2].prompt).toContain('complete result for the step');

    const { body: result } = await http()
      .get(`/api/tasks/${id}/result`)
      .expect(200);
    expect(result.markdown).toContain('## 2. AI step 2');

    await http().post(`/api/tasks/${id}/execute`).expect(409);
  });

  it('retries a rejected step and keeps both attempts', async () => {
    const id = await plannedTask();
    let reviews = 0;
    groq.answer = ({ kind }) =>
      kind === 'review' && ++reviews === 1
        ? {
            content: JSON.stringify({
              passed: false,
              score: 20,
              findings: ['Add prices'],
            }),
          }
        : {};

    await http().post(`/api/tasks/${id}/execute`).expect(202);
    const plan = await waitFor(id, 'completed');

    const { body: attempts } = await http()
      .get(`/api/tasks/${id}/steps/${plan.steps[0].id}/attempts`)
      .expect(200);
    expect(attempts).toMatchObject([
      { number: 1, status: 'rejected', findings: ['Add prices'] },
      { number: 2, status: 'passed', score: 88 },
    ]);
    expect(attempts[0].model).not.toBe(attempts[1].model);
  });

  it('stops at a failed step and continues from it later', async () => {
    const id = await plannedTask();
    groq.answer = ({ kind, prompt }) =>
      kind === 'step' && prompt.includes('(2 of 2)') ? { content: 'No' } : {};

    await http().post(`/api/tasks/${id}/execute`).expect(202);
    const failed = await waitFor(id, 'failed');
    expect(failed.error).toContain('Step 2 did not pass');
    expect(failed.steps.map((s: { status: string }) => s.status)).toEqual([
      'completed',
      'failed',
    ]);
    await http().get(`/api/tasks/${id}/result`).expect(404);

    groq.reset();
    await http().post(`/api/tasks/${id}/execute`).expect(202);
    const plan = await waitFor(id, 'completed');
    expect(plan.error).toBeNull();
    // Only the failed step ran again.
    expect(groq.calls).toHaveLength(2);
  });

  it('protects and cancels a running task', async () => {
    const id = await plannedTask();
    groq.answer = () => ({ hang: true });

    await http().post(`/api/tasks/${id}/execute`).expect(202);
    await vi.waitFor(() =>
      expect(groq.calls.some((call) => call.kind === 'step')).toBe(true),
    );
    await http().post(`/api/tasks/${id}/execute`).expect(409);
    await http().post(`/api/tasks/${id}/plan`).expect(409);
    await http().delete(`/api/tasks/${id}`).expect(409);

    await http().post(`/api/tasks/${id}/cancel`).expect(204);
    const plan = await waitFor(id, 'cancelled');
    expect(plan.steps[0].status).toBe('pending');

    await http().post(`/api/tasks/${id}/cancel`).expect(409);
    await http().delete(`/api/tasks/${id}`).expect(204);
    await http().get(`/api/tasks/${id}`).expect(404);
  });

  it('stops at once when Groq refuses the key', async () => {
    const id = await plannedTask();
    groq.reset();
    groq.answer = () => ({ status: 401 });

    await http().post(`/api/tasks/${id}/execute`).expect(202);
    expect((await waitFor(id, 'failed')).error).toContain('GROQ_API_KEY');
    expect(groq.calls).toHaveLength(1);
  });

  it('needs a plan and an API key to run', async () => {
    const { id } = await createTask();
    await http().post(`/api/tasks/${id}/execute`).expect(409);
    // The refused start must not leave the task marked as running.
    expect((await http().get(`/api/tasks/${id}`)).body.status).toBe('pending');

    vi.stubEnv('GROQ_API_KEY', '');
    await http().post(`/api/tasks/${id}/execute`).expect(503);
    vi.stubEnv('GROQ_API_KEY', 'test');
  });

  it('closes running tasks on shutdown and cut-off ones on start', async () => {
    const running = await plannedTask();
    groq.answer = () => ({ hang: true });
    await http().post(`/api/tasks/${running}/execute`).expect(202);
    await app.close();
    await startApp();
    await waitFor(running, 'cancelled');

    const prisma = app.get(PrismaService);
    await prisma.task.update({
      where: { id: running },
      data: { status: 'running' },
    });
    await prisma.taskPlan.updateMany({
      where: { taskId: running },
      data: { status: 'running' },
    });
    await app.close();
    await startApp();
    expect((await waitFor(running, 'failed')).error).toContain('API stopped');
  });
});
