import { formatDuration, shortModel } from "@/lib/format";
import type { TaskStep } from "@/lib/types";
import { Markdown } from "./markdown";
import { StepAttempts } from "./step-attempts";
import { Badge, Card } from "./ui";

export function StepCard({
  taskId,
  step,
}: {
  taskId: string;
  step: TaskStep;
}) {
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/20 bg-violet-400/10 text-xs font-semibold text-violet-300">
          {step.position}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 break-words font-medium text-white">
              {step.title}
            </h3>
            <Badge>{step.status}</Badge>
          </div>

          <p className="mt-2 break-words text-sm leading-6 text-slate-400">
            {step.description}
          </p>

          {step.model && step.startedAt && step.completedAt && (
            <p className="mt-3 text-xs text-slate-400">
              Done by {shortModel(step.model)} in{" "}
              {formatDuration(
                Date.parse(step.completedAt) - Date.parse(step.startedAt),
              )}
            </p>
          )}

          {step.output && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-violet-300">
                Result
              </summary>
              <div className="mt-3">
                <Markdown>{step.output}</Markdown>
              </div>
            </details>
          )}

          {(step.status === "completed" || step.status === "failed") && (
            <StepAttempts
              key={step.completedAt}
              taskId={taskId}
              stepId={step.id}
            />
          )}
        </div>
      </div>
    </Card>
  );
}
