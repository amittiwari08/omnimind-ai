export const TASK_TYPES = [
  'website',
  'research',
  'coding',
  'image',
  'general',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = [
  'pending',
  'planned',
  'running',
  'completed',
  'failed',
  'cancelled',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TaskRecord {
  id: string;
  input: string;
  taskType: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskStepRecord {
  id: string;
  planId: string;
  position: number;
  title: string;
  description: string;
  stepType: string;
  status: string;
  output: string | null;
  model: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskPlanRecord {
  id: string;
  taskId: string;
  version: number;
  summary: string;
  status: string;
  source: string;
  error: string | null;
  createdAt: Date;
  updatedAt: Date;
  steps: TaskStepRecord[];
}

export type TaskPlanSummary = Omit<TaskPlanRecord, 'steps'>;
