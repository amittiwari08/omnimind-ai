import { BadRequestException } from '@nestjs/common';

import { isTaskType } from './create-task.input.js';
import { TASK_STATUSES, TASK_TYPES } from './task.types.js';
import type { TaskStatus, TaskType } from './task.types.js';

export interface ListTasksQuery {
  status?: TaskStatus;
  taskType?: TaskType;
  search?: string;
  limit: number;
  offset: number;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function parseCount(
  name: string,
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (value === undefined || value === '') return fallback;

  const number = typeof value === 'string' ? Number(value) : NaN;

  if (!Number.isInteger(number) || number < min || number > max) {
    throw new BadRequestException(
      `"${name}" must be a whole number from ${min} to ${max}.`,
    );
  }

  return number;
}

export function parseListTasks(query: Record<string, unknown>): ListTasksQuery {
  const status = query.status || undefined;
  const taskType = query.taskType || undefined;
  const search = query.search || undefined;

  if (
    status !== undefined &&
    !(TASK_STATUSES as readonly unknown[]).includes(status)
  ) {
    throw new BadRequestException(
      `status must be one of: ${TASK_STATUSES.join(', ')}`,
    );
  }

  if (taskType !== undefined && !isTaskType(taskType)) {
    throw new BadRequestException(
      `taskType must be one of: ${TASK_TYPES.join(', ')}`,
    );
  }

  if (search !== undefined && typeof search !== 'string') {
    throw new BadRequestException('"search" must be given once, as text.');
  }

  return {
    status: status as TaskStatus | undefined,
    taskType,
    search: search?.trim() || undefined,
    limit: parseCount('limit', query.limit, DEFAULT_LIMIT, 1, MAX_LIMIT),
    offset: parseCount('offset', query.offset, 0, 0, 1_000_000),
  };
}
