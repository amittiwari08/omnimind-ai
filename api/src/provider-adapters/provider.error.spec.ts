import Groq from 'groq-sdk';

import { ProviderError, toProviderError } from './provider.error.js';

const apiError = (status: number, headers = {}) =>
  Groq.APIError.generate(status, {}, 'failed', new Headers(headers));

describe('toProviderError', () => {
  it.each([
    [401, 'auth', true],
    [403, 'auth', true],
    [400, 'rejected', false],
    [429, 'rate-limit', false],
    [500, 'unavailable', false],
  ])('maps HTTP %i to %s', (status, kind, fatal) => {
    expect(toProviderError(apiError(status))).toMatchObject({ kind, fatal });
  });

  it('keeps how long Groq asks us to wait', () => {
    expect(
      toProviderError(apiError(429, { 'retry-after': '7' })),
    ).toMatchObject({ retryAfterMs: 7000 });
  });

  it('recognises timeouts and unknown errors', () => {
    expect(toProviderError(new Groq.APIConnectionTimeoutError()).kind).toBe(
      'timeout',
    );
    expect(toProviderError(new Error('?')).kind).toBe('unavailable');
  });

  it('returns a provider error unchanged', () => {
    const error = new ProviderError('not-configured');

    expect(toProviderError(error)).toBe(error);
  });
});
