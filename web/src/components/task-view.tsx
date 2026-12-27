"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  cancelTask,
  createPlan,
  deleteTask,
  executeTask,
  getPlan,
  getTask,
  listPlans,
  messageOf,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { PlanSummary, Task, TaskPlan } from "@/lib/types";
import { PlanView } from "./plan-view";
import { ResultActions } from "./result-actions";
import { Badge, Button, Card, Notice } from "./ui";

const RUNNING_MS = 1500;
const OFFLINE_MS = 5000;

type Data = { task: Task; plans: PlanSummary[]; plan: TaskPlan | null };

export function TaskView({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  // null follows the latest version.
  const [version, setVersion] = useState<number | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const [task, plans] = await Promise.all([getTask(id), listPlans(id)]);
        const shown = version ?? plans[0]?.version;
        const plan = shown === undefined ? null : await getPlan(id, shown);

        if (!active) return;
        setData({ task, plans, plan });
        setLoadError("");

        if (task.status === "running") timer = setTimeout(load, RUNNING_MS);
      } catch (error) {
        if (!active) return;
        setLoadError(messageOf(error));

        // Keep trying while the API is away, not for a task that is gone.
        if (error instanceof ApiError && error.status === 0) {
          timer = setTimeout(load, OFFLINE_MS);
        }
      }
    }

    void load();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, version, refresh]);

  async function act(name: string, action: () => Promise<unknown>) {
    setBusy(name);
    setActionError("");

    try {
      await action();
      setVersion(null);
    } catch (error) {
      setActionError(messageOf(error));
    } finally {
      setBusy(null);
      setRefresh((count) => count + 1);
    }
  }

  async function remove() {
    setBusy("delete");

    try {
      await deleteTask(id);
      router.replace("/");
    } catch (error) {
      setActionError(messageOf(error));
      setConfirming(false);
      setBusy(null);
    }
  }

  if (!data) {
    return loadError ? (
      <Notice>{loadError}</Notice>
    ) : (
      <Notice kind="info">Loading the task...</Notice>
    );
  }

  const { task, plans, plan } = data;
  const running = task.status === "running";
  const latest = plans[0];
  // Only the latest version can run.
  const canRun =
    !running &&
    latest !== undefined &&
    latest.status !== "completed" &&
    plan?.id === latest.id;
  const started = plan?.steps.some((step) => step.status !== "pending");

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="block w-fit text-sm text-slate-400 hover:text-white"
      >
        ← All tasks
      </Link>

      <header>
        <div className="flex flex-wrap gap-2">
          <Badge>{task.status}</Badge>
          <Badge>{task.taskType}</Badge>
        </div>
        <h1 className="mt-4 whitespace-pre-wrap break-words text-xl font-semibold leading-8">
          {task.input}
        </h1>
        <p className="mt-2 text-xs text-slate-400">
          Created {formatDate(task.createdAt)}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {running && (
          <Button
            variant="danger"
            disabled={busy !== null}
            onClick={() => act("cancel", () => cancelTask(id))}
          >
            {busy === "cancel" ? "Stopping..." : "Stop"}
          </Button>
        )}
        {canRun && (
          <Button
            variant="primary"
            disabled={busy !== null}
            onClick={() => act("run", () => executeTask(id))}
          >
            {started ? "Continue the plan" : "Run the plan"}
          </Button>
        )}
        <Button
          variant={plan ? "secondary" : "primary"}
          disabled={busy !== null || running}
          onClick={() => act("ai", () => createPlan(id, "ai"))}
        >
          {busy === "ai" ? "Writing the plan..." : "Plan with AI"}
        </Button>
        <Button
          disabled={busy !== null || running}
          onClick={() => act("rules", () => createPlan(id, "rules"))}
        >
          Use a template plan
        </Button>
      </div>

      {(actionError || loadError) && (
        <Notice>{actionError || loadError}</Notice>
      )}

      {task.status === "completed" && (
        <ResultActions id={id} goal={task.input} />
      )}

      {plan ? (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Plan</h2>

            {plans.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-slate-400">
                Version
                <select
                  value={plan.version}
                  onChange={(event) => setVersion(Number(event.target.value))}
                  className="rounded-lg border border-white/10 bg-[#090c12] px-3 py-2 text-sm text-white"
                >
                  {plans.map((item) => (
                    <option key={item.id} value={item.version}>
                      {item.version} · {item.status}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <PlanView taskId={id} plan={plan} />
        </section>
      ) : (
        <Card>
          <p className="text-sm text-slate-300">This task has no plan yet.</p>
          <p className="mt-1 text-sm text-slate-400">
            Let AI write one for this goal, or start from a template.
          </p>
        </Card>
      )}

      {!running && (
        <footer className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
          {confirming ? (
            <>
              <p className="text-sm text-slate-300">
                Delete this task with all plans and results? This cannot be
                undone.
              </p>
              <Button
                variant="danger"
                disabled={busy !== null}
                onClick={remove}
              >
                Delete
              </Button>
              <Button onClick={() => setConfirming(false)}>Keep it</Button>
            </>
          ) : (
            <Button onClick={() => setConfirming(true)}>Delete task</Button>
          )}
        </footer>
      )}
    </div>
  );
}
