import { BadGatewayException, Injectable } from '@nestjs/common';

import { ModelSelectorService } from '../models/model-selector.service.js';
import { planRequest } from './plan-prompt.js';
import { PLAN_TEMPLATES } from './plan-templates.js';
import { GroqProvider } from '../provider-adapters/groq.provider.js';

export interface PlannedStep {
  position: number;
  title: string;
  description: string;
  stepType: string;
}

export interface TaskPlanDraft {
  summary: string;
  steps: PlannedStep[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Injectable()
export class PlannerService {
  constructor(
    private readonly groqProvider: GroqProvider,
    private readonly models: ModelSelectorService,
  ) {}

  // Rule-based planner: fixed templates, no API key needed.
  createDraft(input: string, taskType: string): TaskPlanDraft {
    const steps = PLAN_TEMPLATES[taskType] ?? PLAN_TEMPLATES.general;

    return {
      summary: `Execution plan for: ${input}`,
      steps: steps.map((step) => ({ ...step })),
    };
  }

  // AI-powered planner using Groq.
  async createAiDraft(input: string, taskType: string): Promise<TaskPlanDraft> {
    const response = await this.groqProvider.complete(
      planRequest(this.models.forPlanning().id, input, taskType),
    );

    let parsed: unknown;

    try {
      parsed = JSON.parse(response.content);
    } catch {
      throw new BadGatewayException('AI planner returned invalid JSON.');
    }

    if (
      !isRecord(parsed) ||
      typeof parsed.summary !== 'string' ||
      !Array.isArray(parsed.steps)
    ) {
      throw new BadGatewayException(
        'AI planner returned an invalid plan structure.',
      );
    }

    if (parsed.summary.trim().length === 0 || parsed.summary.length > 500) {
      throw new BadGatewayException(
        'AI planner returned an invalid plan summary.',
      );
    }

    if (parsed.steps.length < 1 || parsed.steps.length > 15) {
      throw new BadGatewayException(
        'AI planner must return between 1 and 15 steps.',
      );
    }

    const validatedSteps: PlannedStep[] = parsed.steps.map((step, index) => {
      if (
        !isRecord(step) ||
        typeof step.position !== 'number' ||
        !Number.isInteger(step.position) ||
        step.position < 1 ||
        typeof step.title !== 'string' ||
        typeof step.description !== 'string' ||
        typeof step.stepType !== 'string'
      ) {
        throw new BadGatewayException(
          `AI planner returned an invalid step at position ${index + 1}.`,
        );
      }

      const title = step.title.trim();
      const description = step.description.trim();
      const stepType = step.stepType.trim().toLowerCase();

      if (
        title.length === 0 ||
        title.length > 160 ||
        description.length === 0 ||
        description.length > 2000 ||
        !/^[a-z0-9-]{1,60}$/.test(stepType)
      ) {
        throw new BadGatewayException(
          `AI planner returned invalid step content at position ${index + 1}.`,
        );
      }

      return {
        position: step.position,
        title,
        description,
        stepType,
      };
    });

    const positions = new Set(validatedSteps.map((step) => step.position));

    if (positions.size !== validatedSteps.length) {
      throw new BadGatewayException(
        'AI planner returned duplicate step positions.',
      );
    }

    // Normalize positions into a continuous sequence.
    validatedSteps.sort((a, b) => a.position - b.position);

    const normalizedSteps = validatedSteps.map((step, index) => ({
      ...step,
      position: index + 1,
    }));

    return {
      summary: parsed.summary.trim(),
      steps: normalizedSteps,
    };
  }
}
