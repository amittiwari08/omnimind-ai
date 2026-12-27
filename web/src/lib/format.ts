export function formatDuration(ms: number): string {
  if (ms < 1000) return "under 1 s";

  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;

  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// "openai/gpt-oss-120b" is shown as "gpt-oss-120b".
export function shortModel(id: string): string {
  return id.slice(id.lastIndexOf("/") + 1);
}

export function progressOf(steps: { status: string }[]) {
  const done = steps.filter((step) => step.status === "completed").length;

  return {
    done,
    total: steps.length,
    percent: steps.length === 0 ? 0 : Math.round((done / steps.length) * 100),
  };
}

export function fileNameFor(goal: string): string {
  const slug = goal
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .slice(0, 50)
    .replace(/^-+|-+$/g, "");

  return `${slug || "result"}.md`;
}
