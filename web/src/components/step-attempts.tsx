"use client";

import { useState } from "react";
import { listAttempts, messageOf } from "@/lib/api";
import { formatDuration, shortModel } from "@/lib/format";
import type { StepAttempt } from "@/lib/types";
import { Badge } from "./ui";

// Loaded when opened. The parent remounts this when the step changes.
export function StepAttempts({
  taskId,
  stepId,
}: {
  taskId: string;
  stepId: string;
}) {
  const [attempts, setAttempts] = useState<StepAttempt[] | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      setAttempts(await listAttempts(taskId, stepId));
      setError("");
    } catch (failure) {
      setError(messageOf(failure));
    }
  }

  return (
    <details
      className="mt-3"
      onToggle={(event) => {
        if (event.currentTarget.open) void load();
      }}
    >
      <summary className="cursor-pointer text-sm font-medium text-violet-300">
        Checks
      </summary>

      <div className="mt-3 space-y-3">
        {error && <p className="text-sm text-red-300">{error}</p>}

        {attempts?.map((attempt) => (
          <div
            key={attempt.id}
            className="rounded-lg border border-white/10 p-3 text-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">Attempt {attempt.number}</span>
              <Badge>{attempt.status}</Badge>
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Written by {shortModel(attempt.model)}
              {attempt.reviewer &&
                `, reviewed by ${shortModel(attempt.reviewer)}`}
              {attempt.score !== null && `, score ${attempt.score} of 100`} ·{" "}
              {formatDuration(attempt.durationMs)}
            </p>

            {attempt.findings.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-slate-300">
                {attempt.findings.map((finding, index) => (
                  <li key={index}>{finding}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
