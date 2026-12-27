"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listTasks, messageOf, PAGE_SIZE } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Task } from "@/lib/types";
import { Badge, Button, Notice } from "./ui";

export function TaskList() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    listTasks().then(
      (page) => {
        if (!active) return;
        setTasks(page);
        setHasMore(page.length === PAGE_SIZE);
      },
      (failure) => active && setError(messageOf(failure)),
    );

    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    const shown = tasks ?? [];

    try {
      const page = await listTasks({ offset: shown.length });
      const known = new Set(shown.map((task) => task.id));

      // A task created meanwhile shifts the pages, so repeats are skipped.
      setTasks([...shown, ...page.filter((task) => !known.has(task.id))]);
      setHasMore(page.length === PAGE_SIZE);
      setError("");
    } catch (failure) {
      setError(messageOf(failure));
    }
  }

  return (
    <section className="mt-12">
      <h2 className="text-lg font-semibold">Your tasks</h2>

      <div className="mt-5 space-y-3">
        {error && <Notice>{error}</Notice>}

        {tasks === null && !error && (
          <Notice kind="info">Loading your tasks...</Notice>
        )}

        {tasks?.length === 0 && (
          <Notice kind="info">No tasks yet. Create your first one above.</Notice>
        )}

        {tasks?.map((task) => (
          <Link
            key={task.id}
            href={`/tasks/${task.id}`}
            className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-white/25 sm:flex-row sm:items-start sm:p-5"
          >
            <span className="min-w-0">
              <span className="line-clamp-2 break-words text-sm font-medium">
                {task.input}
              </span>
              <span className="mt-2 block text-xs text-slate-400">
                {formatDate(task.createdAt)}
              </span>
            </span>
            <span className="flex shrink-0 gap-2">
              <Badge>{task.taskType}</Badge>
              <Badge>{task.status}</Badge>
            </span>
          </Link>
        ))}

        {hasMore && <Button onClick={loadMore}>Show more</Button>}
      </div>
    </section>
  );
}
