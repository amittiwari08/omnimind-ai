import type { TaskStep } from "@/lib/types";
import { Badge, Card } from "./ui";

export function StepCard({ step }: { step: TaskStep }) {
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
        </div>
      </div>
    </Card>
  );
}
