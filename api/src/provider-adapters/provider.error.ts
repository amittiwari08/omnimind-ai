import { ServiceUnavailableException } from '@nestjs/common';
import Groq from 'groq-sdk';

export type ProviderErrorKind =
  | 'not-configured'
  | 'auth'
  | 'rate-limit'
  | 'timeout'
  | 'unavailable'
  | 'rejected'
  | 'unreadable';

const MESSAGES: Record<ProviderErrorKind, string> = {
  'not-configured': 'Groq API key is not configured. Check api/.env.',
  auth: 'Groq rejected the API key. Check GROQ_API_KEY in api/.env.',
  'rate-limit': 'Groq rate limit reached. Try again shortly.',
  timeout: 'Groq did not answer in time.',
  unavailable: 'Groq is not reachable or returned an error.',
  rejected: 'Groq rejected the request.',
  unreadable: 'The answer from Groq could not be read.',
};

export class ProviderError extends ServiceUnavailableException {
  constructor(
    readonly kind: ProviderErrorKind,
    readonly retryAfterMs = 0,
  ) {
    super(MESSAGES[kind]);
  }

  // With a missing or refused key, every further call fails the same way.
  get fatal(): boolean {
    return this.kind === 'not-configured' || this.kind === 'auth';
  }
}

export function toProviderError(error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;

  // The timeout error is a kind of connection error, so it is checked first.
  if (error instanceof Groq.APIConnectionTimeoutError) {
    return new ProviderError('timeout');
  }

  if (error instanceof Groq.APIError) {
    if (error.status === 401 || error.status === 403) {
      return new ProviderError('auth');
    }

    if (error.status === 429) {
      const seconds = Number(error.headers?.get('retry-after'));
      return new ProviderError(
        'rate-limit',
        Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0,
      );
    }

    if (error.status !== undefined && error.status < 500) {
      return new ProviderError('rejected');
    }
  }

  return new ProviderError('unavailable');
}
