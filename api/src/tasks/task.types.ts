export const TASK_TYPES = [
  'website',
  'research',
  'coding',
  'image',
  'general',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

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
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskPlanRecord {
  id: string;
  taskId: string;
  version: number;
  summary: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  steps: TaskStepRecord[];
}

export type TaskPlanSummary = Omit<TaskPlanRecord, 'steps'>;
