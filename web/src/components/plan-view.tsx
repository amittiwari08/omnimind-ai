import { formatDate, progressOf } from "@/lib/format";
import type { TaskPlan } from "@/lib/types";
import { StepCard } from "./step-card";
import { Card, Notice } from "./ui";

export function PlanView({
  taskId,
  plan,
}: {
  taskId: string;
  plan: TaskPlan;
}) {
  const { done, total, percent } = progressOf(plan.steps);

  return (
    <div className="space-y-3">
      <Card>
        <p className="break-words text-sm leading-6 text-slate-300">
          {plan.summary}
        </p>

        <div
          role="progressbar"
          aria-label="Steps completed"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={total}
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"
        >
          <div
            className="h-full rounded-full bg-emerald-400 transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>

        <p className="mt-3 text-xs text-slate-400">
          {done} of {total} steps done ·{" "}
          {plan.source === "ai" ? "Written by AI" : "Built from a template"} ·{" "}
          {formatDate(plan.createdAt)}
        </p>
      </Card>

      {plan.error && <Notice>{plan.error}</Notice>}

      {plan.steps.map((step) => (
        <StepCard key={step.id} taskId={taskId} step={step} />
      ))}
    </div>
  );
}
