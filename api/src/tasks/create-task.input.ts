import { BadRequestException } from '@nestjs/common';

import { TASK_TYPES } from './task.types.js';
import type { TaskType } from './task.types.js';

export const MAX_INPUT_LENGTH = 10_000;

export interface CreateTaskInput {
  input: string;
  taskType: TaskType;
}

export function isTaskType(value: unknown): value is TaskType {
  return TASK_TYPES.includes(value as TaskType);
}

export function parseCreateTask(payload: unknown): CreateTaskInput {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload)
  ) {
    throw new BadRequestException('Request body must be a JSON object.');
  }

  const { input, taskType = 'general' } = payload as Record<string, unknown>;

  if (typeof input !== 'string' || input.trim().length === 0) {
    throw new BadRequestException('"input" must be a non-empty string.');
  }

  if (input.trim().length > MAX_INPUT_LENGTH) {
    throw new BadRequestException(
      `"input" must be at most ${MAX_INPUT_LENGTH} characters.`,
    );
  }

  if (!isTaskType(taskType)) {
    throw new BadRequestException(
      `taskType must be one of: ${TASK_TYPES.join(', ')}`,
    );
  }

  return { input: input.trim(), taskType };
}
