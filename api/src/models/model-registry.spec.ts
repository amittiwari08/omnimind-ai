import { MODELS } from './model-registry.js';

describe('MODELS', () => {
  it('has unique ids', () => {
    expect(new Set(MODELS.map((model) => model.id)).size).toBe(MODELS.length);
  });

  it.each(['reasoning', 'writing', 'fast'] as const)(
    'offers at least two models for %s work',
    (capability) => {
      const matches = MODELS.filter((model) =>
        model.capabilities.includes(capability),
      );

      expect(matches.length).toBeGreaterThanOrEqual(2);
    },
  );

  it('has two strict JSON models, so a reviewer can differ from the writer', () => {
    expect(MODELS.filter((model) => model.strictJson).length).toBe(2);
  });
});
