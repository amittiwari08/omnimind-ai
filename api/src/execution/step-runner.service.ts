import { Injectable } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

import { ModelSelectorService } from '../models/model-selector.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GroqProvider } from '../provider-adapters/groq.provider.js';
import { ProviderError } from '../provider-adapters/provider.error.js';
import { VerifierService } from '../verification/verifier.service.js';
import type { Verdict } from '../verification/verifier.service.js';
import { STEP_SYSTEM_PROMPT, stepPrompt } from './step-prompt.js';
import type { StepContext } from './step-prompt.js';

export const MAX_ATTEMPTS = 3;
const MAX_OUTPUT_TOKENS = 4000;
const MAX_WAIT_MS = 60_000;

export type StepResult =
  | { passed: true; output: string; model: string }
  | { passed: false; reason: string };

interface AttemptRecord {
  status: 'passed' | 'rejected' | 'error';
  model: string;
  output?: string;
  verdict?: Verdict;
  findings: string[];
}

@Injectable()
export class StepRunnerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly groq: GroqProvider,
    private readonly models: ModelSelectorService,
    private readonly verifier: VerifierService,
  ) {}

  // Tries a step up to MAX_ATTEMPTS times. Every try uses the next suitable
  // model and hears what was wrong with the one before.
  async run(
    step: { id: string; stepType: string },
    context: Omit<StepContext, 'feedback'>,
    signal: AbortSignal,
  ): Promise<StepResult> {
    // A resumed step keeps counting where it stopped.
    const earlier = await this.prisma.stepAttempt.count({
      where: { stepId: step.id },
    });

    let feedback: string[] = [];
    let lastFindings: string[] = [];

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      signal.throwIfAborted();

      const model = this.models.forStep(step.stepType, earlier + attempt);
      const startedAt = Date.now();
      const record: AttemptRecord = {
        status: 'error',
        model: model.id,
        findings: [],
      };
      let failure: ProviderError | null = null;

      try {
        const output = await this.groq.complete({
          model: model.id,
          system: STEP_SYSTEM_PROMPT,
          user: stepPrompt({ ...context, feedback }),
          maxTokens: MAX_OUTPUT_TOKENS,
          reasoningEffort: model.reasoning ? 'low' : undefined,
          signal,
        });
        record.output = output.content;

        const verdict = await this.verifier.verify({
          goal: context.goal,
          step: context.step,
          output,
          writerId: model.id,
          signal,
        });
        record.verdict = verdict;
        record.findings = verdict.findings;
        record.status = verdict.passed ? 'passed' : 'rejected';
      } catch (error) {
        if (!(error instanceof ProviderError)) throw error;
        failure = error;
        record.findings = [error.message];
      }

      await this.save(step.id, earlier + attempt, record, startedAt);

      if (record.status === 'passed') {
        return { passed: true, output: record.output ?? '', model: model.id };
      }

      lastFindings = record.findings;

      if (failure?.fatal) break;

      if (record.status === 'rejected') feedback = record.findings;

      if (failure && attempt < MAX_ATTEMPTS) {
        await sleep(Math.min(failure.retryAfterMs, MAX_WAIT_MS), undefined, {
          signal,
        });
      }
    }

    return { passed: false, reason: lastFindings.join(' ') };
  }

  private async save(
    stepId: string,
    number: number,
    record: AttemptRecord,
    startedAt: number,
  ): Promise<void> {
    await this.prisma.stepAttempt.create({
      data: {
        stepId,
        number,
        status: record.status,
        model: record.model,
        reviewer: record.verdict?.reviewer,
        output: record.output,
        score: record.verdict?.score,
        findings: record.findings,
        durationMs: Date.now() - startedAt,
      },
    });
  }
}
