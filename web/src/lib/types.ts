export const TASK_TYPES = [
  "general",
  "website",
  "coding",
  "research",
  "image",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = [
  "pending",
  "planned",
  "running",
  "completed",
  "failed",
  "cancelled",
] as const;

export type Task = {
  id: string;
  input: string;
  taskType: string;
  status: string;
  createdAt: string;
};

export type TaskStep = {
  id: string;
  position: number;
  title: string;
  description: string;
  stepType: string;
  status: string;
  output: string | null;
  model: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

export type PlanSummary = {
  id: string;
  version: number;
  summary: string;
  status: string;
  source: string;
  error: string | null;
  createdAt: string;
};

export type TaskPlan = PlanSummary & { steps: TaskStep[] };

export type StepAttempt = {
  id: string;
  number: number;
  status: "passed" | "rejected" | "error";
  model: string;
  reviewer: string | null;
  output: string | null;
  score: number | null;
  findings: string[];
  durationMs: number;
};

export type ModelInfo = {
  id: string;
  name: string;
  provider: string;
  capabilities: string[];
  strictJson: boolean;
  description: string;
  enabled: boolean;
};

export type Health = { status: string; aiConfigured: boolean };

export type TaskFilters = { status?: string; search?: string; offset?: number };
