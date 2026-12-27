import type {
  Health,
  ModelInfo,
  PlanSummary,
  StepAttempt,
  Task,
  TaskFilters,
  TaskPlan,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export const PAGE_SIZE = 20;

export class ApiError extends Error {
  // Status 0 means that the API could not be reached.
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function readMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;

  const { message, findings } = body as Record<string, unknown>;
  const lines = [message, findings].flat().filter((x) => typeof x === "string");

  return lines.length > 0 ? lines.join(" ") : null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/api${path}`, init);
  } catch {
    throw new ApiError(
      `Could not reach the API at ${API_URL}. Check that it is running.`,
      0,
    );
  }

  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      readMessage(body) ?? `The API answered with status ${response.status}.`,
      response.status,
    );
  }

  return body as T;
}

const post = <T>(path: string) => request<T>(path, { method: "POST" });

export function listTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const query = new URLSearchParams({ limit: String(PAGE_SIZE) });

  if (filters.status) query.set("status", filters.status);
  if (filters.search) query.set("search", filters.search);
  if (filters.offset) query.set("offset", String(filters.offset));

  return request(`/tasks?${query}`);
}

export const createTask = (input: string, taskType: string) =>
  request<Task>("/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input, taskType }),
  });

export const getTask = (id: string) => request<Task>(`/tasks/${id}`);

export const deleteTask = (id: string) =>
  request<void>(`/tasks/${id}`, { method: "DELETE" });

export const createPlan = (id: string, source: "ai" | "rules") =>
  post<TaskPlan>(`/tasks/${id}/${source === "ai" ? "ai-plan" : "plan"}`);

export const listPlans = (id: string) =>
  request<PlanSummary[]>(`/tasks/${id}/plans`);

export const getPlan = (id: string, version: number) =>
  request<TaskPlan>(`/tasks/${id}/plans/${version}`);

export const executeTask = (id: string) =>
  post<TaskPlan>(`/tasks/${id}/execute`);

export const cancelTask = (id: string) => post<void>(`/tasks/${id}/cancel`);

export const listAttempts = (id: string, stepId: string) =>
  request<StepAttempt[]>(`/tasks/${id}/steps/${stepId}/attempts`);

export const getResult = (id: string) =>
  request<{ version: number; markdown: string }>(`/tasks/${id}/result`);

export const listModels = () => request<ModelInfo[]>("/models");

export const getHealth = () => request<Health>("/health");
