import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';

import { ProviderError, toProviderError } from './provider.error.js';

export interface CompletionRequest {
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  temperature?: number;
  reasoningEffort?: 'low' | 'medium' | 'high';
  // When given, the answer must be JSON that matches this schema.
  schema?: { name: string; schema: Record<string, unknown> };
  signal?: AbortSignal;
}

export interface Completion {
  content: string;
  model: string;
  // The model ran out of tokens before it finished.
  truncated: boolean;
}

@Injectable()
export class GroqProvider {
  private client: Groq | null = null;

  isConfigured(): boolean {
    return Boolean(process.env.GROQ_API_KEY?.trim());
  }

  private getClient(): Groq {
    if (!this.isConfigured()) {
      throw new ProviderError('not-configured');
    }

    this.client ??= new Groq({
      apiKey: process.env.GROQ_API_KEY?.trim(),
      timeout: 60_000,
      maxRetries: 0,
    });

    return this.client;
  }

  async complete(request: CompletionRequest): Promise<Completion> {
    const client = this.getClient();

    try {
      const response = await client.chat.completions.create(
        {
          model: request.model,
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
          temperature: request.temperature ?? 0.2,
          max_completion_tokens: request.maxTokens,
          reasoning_effort: request.reasoningEffort,
          response_format: request.schema && {
            type: 'json_schema',
            json_schema: { ...request.schema, strict: true },
          },
        },
        { signal: request.signal },
      );

      const choice = response.choices[0];
      const truncated = choice?.finish_reason === 'length';
      const content = choice?.message?.content ?? '';

      if (!content && !truncated) {
        throw new ProviderError('unavailable');
      }

      return { content, model: response.model, truncated };
    } catch (error) {
      // A cancelled run is not a provider failure.
      request.signal?.throwIfAborted();
      throw toProviderError(error);
    }
  }
}
