import type { PrismaService } from '../prisma/prisma.service.js';
import { HealthController } from './health.controller.js';

function controllerWith(queryRaw: () => Promise<unknown>) {
  return new HealthController({
    $queryRaw: queryRaw,
  } as unknown as PrismaService);
}

describe('HealthController', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('reports the database and whether AI is configured', async () => {
    vi.stubEnv('GROQ_API_KEY', '');

    await expect(
      controllerWith(() => Promise.resolve([1])).check(),
    ).resolves.toEqual({
      status: 'ok',
      database: 'connected',
      aiConfigured: false,
    });
  });

  it('returns 503 when the database is down', async () => {
    await expect(
      controllerWith(() => Promise.reject(new Error('down'))).check(),
    ).rejects.toMatchObject({ status: 503 });
  });
});
