import { ModelSelectorService } from './model-selector.service.js';

describe('ModelSelectorService', () => {
  const selector = new ModelSelectorService();

  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['analysis', 'openai/gpt-oss-120b'],
    ['implementation', 'openai/gpt-oss-120b'],
    ['something-new', 'openai/gpt-oss-120b'],
    ['constructor', 'openai/gpt-oss-120b'],
    ['delivery', 'llama-3.3-70b-versatile'],
    ['inspection', 'openai/gpt-oss-20b'],
  ])('starts %s steps on %s', (stepType, id) => {
    expect(selector.forStep(stepType, 1).id).toBe(id);
  });

  it('uses a different model for each attempt, then starts over', () => {
    const ids = [1, 2, 3, 4].map((n) => selector.forStep('analysis', n).id);

    expect(new Set(ids).size).toBe(4);
    expect(selector.forStep('analysis', 5).id).toBe(ids[0]);
  });

  it('never lets a model review its own work while another can', () => {
    for (const { id } of selector.available()) {
      const reviewer = selector.forReview(id);

      expect(reviewer.id).not.toBe(id);
      expect(reviewer.strictJson).toBe(true);
    }
  });

  it('plans with the fast model, or the other strict one', () => {
    expect(selector.forPlanning().id).toBe('openai/gpt-oss-20b');

    vi.stubEnv('DISABLED_MODELS', 'openai/gpt-oss-20b');
    expect(selector.forPlanning().id).toBe('openai/gpt-oss-120b');
  });

  it('skips disabled models', () => {
    vi.stubEnv('DISABLED_MODELS', 'openai/gpt-oss-120b, x');

    expect(selector.forStep('analysis', 1).id).not.toBe('openai/gpt-oss-120b');
    expect(selector.forReview('openai/gpt-oss-20b').id).toBe(
      'openai/gpt-oss-20b',
    );
  });

  it('explains when nothing is left', () => {
    vi.stubEnv(
      'DISABLED_MODELS',
      selector
        .available()
        .map((model) => model.id)
        .join(','),
    );

    expect(() => selector.forStep('analysis', 1)).toThrow('disabled');
    expect(() => selector.forReview('x')).toThrow('review');
  });
});
