import { Injectable } from '@nestjs/common';

import { ModelSelectorService } from '../models/model-selector.service.js';
import { GroqProvider } from '../provider-adapters/groq.provider.js';
import { ProviderError } from '../provider-adapters/provider.error.js';
import { checkOutput } from './output-checks.js';
import type { StepOutput } from './output-checks.js';
import {
  REVIEW_SCHEMA,
  REVIEW_SYSTEM_PROMPT,
  reviewPrompt,
} from './review-prompt.js';
import type { ReviewSubject } from './review-prompt.js';

export const PASS_SCORE = 60;

export interface Verdict {
  passed: boolean;
  findings: string[];
  // Empty when the quick checks already rejected the output.
  score: number | null;
  reviewer: string | null;
}

export interface VerifyRequest extends Omit<ReviewSubject, 'output'> {
  output: StepOutput;
  writerId: string;
  signal?: AbortSignal;
}

@Injectable()
export class VerifierService {
  constructor(
    private readonly groq: GroqProvider,
    private readonly models: ModelSelectorService,
  ) {}

  async verify(request: VerifyRequest): Promise<Verdict> {
    const findings = checkOutput(request.output);

    if (findings.length > 0) {
      return { passed: false, findings, score: null, reviewer: null };
    }

    const reviewer = this.models.forReview(request.writerId);
    const { content } = await this.groq.complete({
      model: reviewer.id,
      system: REVIEW_SYSTEM_PROMPT,
      user: reviewPrompt({
        goal: request.goal,
        step: request.step,
        output: request.output.content,
      }),
      temperature: 0,
      maxTokens: 1500,
      reasoningEffort: reviewer.reasoning ? 'low' : undefined,
      schema: { name: 'omnimind_review', schema: REVIEW_SCHEMA },
      signal: request.signal,
    });

    return { ...parseReview(content), reviewer: reviewer.id };
  }
}

export function parseReview(content: string): Omit<Verdict, 'reviewer'> {
  let review: Record<string, unknown>;

  try {
    review = (JSON.parse(content) ?? {}) as Record<string, unknown>;
  } catch {
    review = {};
  }

  const { passed, score, findings } = review;

  // A review that cannot be read must never count as a pass.
  if (
    typeof passed !== 'boolean' ||
    typeof score !== 'number' ||
    !Array.isArray(findings) ||
    !findings.every((finding) => typeof finding === 'string')
  ) {
    throw new ProviderError('unreadable');
  }

  const rounded = Math.round(Math.min(100, Math.max(0, score)));
  const accepted = passed && rounded >= PASS_SCORE;

  return {
    passed: accepted,
    score: rounded,
    findings:
      accepted || findings.length > 0
        ? findings
        : [`The reviewer scored the result ${rounded} out of 100.`],
  };
}
