import { ModelSelectorService } from '../models/model-selector.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { GroqProvider } from '../provider-adapters/groq.provider.js';
import { ProviderError } from '../provider-adapters/provider.error.js';
import type { VerifierService } from '../verification/verifier.service.js';
import { StepRunnerService } from './step-runner.service.js';

const step = { id: 'step', stepType: 'analysis' };
const context = {
  goal: 'Goal',
  taskType: 'general',
  step: { position: 1, title: 'Title', description: 'Do it.' },
  totalSteps: 1,
  previous: [],
};

function setup(earlierAttempts = 0) {
  const complete = vi.fn().mockResolvedValue({ content: 'out' });
  const verify = vi.fn();
  const create = vi.fn();
  const runner = new StepRunnerService(
    {
      stepAttempt: { count: () => Promise.resolve(earlierAttempts), create },
    } as unknown as PrismaService,
    { complete } as unknown as GroqProvider,
    new ModelSelectorService(),
    { verify } as unknown as VerifierService,
  );
  const run = (signal = new AbortController().signal) =>
    runner.run(step, context, signal);
  const saved = () => create.mock.calls.map(([{ data }]) => data);

  return { complete, verify, run, saved };
}

const verdict = (passed: boolean, findings: string[] = []) => ({
  passed,
  findings,
  score: passed ? 90 : 20,
  reviewer: 'r',
});

describe('StepRunnerService', () => {
  it('returns the first result that passes', async () => {
    const { verify, run, saved } = setup();
    verify.mockResolvedValue(verdict(true));

    await expect(run()).resolves.toMatchObject({ passed: true, output: 'out' });
    expect(saved()).toMatchObject([{ number: 1, status: 'passed', score: 90 }]);
  });

  it('retries on another model with the reviewer feedback', async () => {
    const { complete, verify, run, saved } = setup();
    verify
      .mockResolvedValueOnce(verdict(false, ['No prices']))
      .mockResolvedValueOnce(verdict(true));

    await expect(run()).resolves.toMatchObject({ passed: true });

    const [first, second] = complete.mock.calls.map(([request]) => request);
    expect(first.user).not.toContain('No prices');
    expect(second.user).toContain('No prices');
    expect(second.model).not.toBe(first.model);
    expect(saved().map(({ status }) => status)).toEqual(['rejected', 'passed']);
  });

  it('gives up after three tries and says why', async () => {
    const { verify, run, saved } = setup();
    verify.mockResolvedValue(verdict(false, ['Still wrong']));

    await expect(run()).resolves.toEqual({
      passed: false,
      reason: 'Still wrong',
    });
    expect(saved()).toHaveLength(3);
  });

  it('retries after a temporary failure, but not after a refused key', async () => {
    const temporary = setup();
    temporary.complete.mockRejectedValueOnce(new ProviderError('timeout'));
    temporary.verify.mockResolvedValue(verdict(true));
    await expect(temporary.run()).resolves.toMatchObject({ passed: true });

    const refused = setup();
    refused.complete.mockRejectedValue(new ProviderError('auth'));
    await expect(refused.run()).resolves.toMatchObject({ passed: false });
    expect(refused.saved()).toHaveLength(1);
  });

  it('continues the numbering of a resumed step', async () => {
    const { verify, run, saved } = setup(3);
    verify.mockResolvedValue(verdict(true));
    await run();

    expect(saved()[0].number).toBe(4);
  });

  it('stops when the run is cancelled', async () => {
    const { complete, run } = setup();

    await expect(run(AbortSignal.abort())).rejects.toThrow();
    expect(complete).not.toHaveBeenCalled();
  });
});
