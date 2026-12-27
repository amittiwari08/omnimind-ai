import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { MODELS } from './model-registry.js';
import type { Capability, ModelInfo } from './model-registry.js';

const CAPABILITY_BY_STEP_TYPE: Record<string, Capability> = {
  selection: 'fast',
  inspection: 'fast',
  design: 'writing',
  delivery: 'writing',
  writing: 'writing',
  documentation: 'writing',
};

@Injectable()
export class ModelSelectorService {
  // Steps of an unlisted type count as reasoning work.
  capabilityFor(stepType: string): Capability {
    return Object.hasOwn(CAPABILITY_BY_STEP_TYPE, stepType)
      ? CAPABILITY_BY_STEP_TYPE[stepType]
      : 'reasoning';
  }

  available(): ModelInfo[] {
    const disabled = new Set(
      (process.env.DISABLED_MODELS ?? '').split(',').map((id) => id.trim()),
    );

    return MODELS.filter((model) => !disabled.has(model.id));
  }

  // Models for a step, best first: those that prefer this kind of work, then
  // those that can also do it, then the rest.
  candidates(stepType: string): ModelInfo[] {
    const capability = this.capabilityFor(stepType);
    const rank = (model: ModelInfo) => {
      const index = model.capabilities.indexOf(capability);
      return index === -1 ? Infinity : index;
    };

    // Infinity - Infinity is NaN, so equal ranks are compared first.
    return this.available().sort((a, b) =>
      rank(a) === rank(b) ? 0 : rank(a) - rank(b),
    );
  }

  // Each new attempt moves on to the next candidate.
  forStep(stepType: string, attempt: number): ModelInfo {
    const candidates = this.candidates(stepType);

    if (candidates.length === 0) {
      throw new ServiceUnavailableException(
        'Every model is disabled. Check DISABLED_MODELS in api/.env.',
      );
    }

    return candidates[(attempt - 1) % candidates.length];
  }

  // Plans need strict JSON. The fast model is enough.
  forPlanning(): ModelInfo {
    return this.forReview('');
  }

  // A model should not mark its own work when another one can.
  forReview(writerId: string): ModelInfo {
    const reviewers = this.available().filter((model) => model.strictJson);
    const reviewer =
      reviewers.find(
        (model) => model.id !== writerId && model.capabilities.includes('fast'),
      ) ??
      reviewers.find((model) => model.id !== writerId) ??
      reviewers[0];

    if (!reviewer) {
      throw new ServiceUnavailableException(
        'No model that can plan or review is enabled. Check DISABLED_MODELS in api/.env.',
      );
    }

    return reviewer;
  }
}
