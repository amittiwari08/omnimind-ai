import { ModelSelectorService } from '../models/model-selector.service.js';
import type { GroqProvider } from '../provider-adapters/groq.provider.js';
import { parseReview, VerifierService } from './verifier.service.js';

const review = (over = {}) =>
  JSON.stringify({ passed: true, score: 90, findings: [], ...over });

describe('VerifierService', () => {
  const request = {
    goal: 'Build a site',
    step: { position: 1, title: 'Plan', description: 'List the pages.' },
    writerId: 'openai/gpt-oss-20b',
  };

  it('asks a different model to review', async () => {
    const complete = vi.fn().mockResolvedValue({ content: review() });
    const verifier = new VerifierService(
      { complete } as unknown as GroqProvider,
      new ModelSelectorService(),
    );

    const verdict = await verifier.verify({
      ...request,
      output: {
        content: 'Pages: home, menu, contact. Each one has a header.',
        truncated: false,
      },
    });

    expect(verdict).toMatchObject({ passed: true, score: 90 });
    expect(verdict.reviewer).toBe('openai/gpt-oss-120b');
  });

  it('does not spend a model call on output that fails the quick checks', async () => {
    const complete = vi.fn();
    const verifier = new VerifierService(
      { complete } as unknown as GroqProvider,
      new ModelSelectorService(),
    );

    const verdict = await verifier.verify({
      ...request,
      output: { content: '', truncated: false },
    });

    expect(verdict.passed).toBe(false);
    expect(complete).not.toHaveBeenCalled();
  });
});

describe('parseReview', () => {
  it('turns down a low score even when the reviewer says it passed', () => {
    const verdict = parseReview(review({ score: 40 }));

    expect(verdict.passed).toBe(false);
    expect(verdict.findings).toHaveLength(1);
  });

  it('keeps the score between 0 and 100', () => {
    expect(parseReview(review({ score: 400 })).score).toBe(100);
  });

  it.each(['', 'null', '[]', '{}', review({ findings: [1] })])(
    'never treats %j as a pass',
    (content) => {
      expect(() => parseReview(content)).toThrow('could not be read');
    },
  );
});
