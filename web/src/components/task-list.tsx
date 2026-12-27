"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listTasks, messageOf, PAGE_SIZE } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { TASK_STATUSES, type Task } from "@/lib/types";
import { Badge, Button, Notice } from "./ui";

export function TaskList() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const filtered = search !== "" || status !== "";

  useEffect(() => {
    let active = true;

    // Wait for a pause in typing before asking the API.
    const timer = setTimeout(
      () =>
        listTasks({ search, status }).then(
          (page) => {
            if (!active) return;
            setTasks(page);
            setHasMore(page.length === PAGE_SIZE);
            setError("");
          },
          (failure) => active && setError(messageOf(failure)),
        ),
      search ? 250 : 0,
    );

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, status]);

  async function loadMore() {
    const shown = tasks ?? [];

    try {
      const page = await listTasks({
        search,
        status,
        offset: shown.length,
      });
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Your tasks</h2>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-44 rounded-lg border border-white/10 bg-[#090c12] px-3 py-2 text-sm placeholder:text-slate-500"
          />
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border border-white/10 bg-[#090c12] px-3 py-2 text-sm capitalize"
          >
            <option value="">All statuses</option>
            {TASK_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {error && <Notice>{error}</Notice>}

        {tasks === null && !error && (
          <Notice kind="info">Loading your tasks...</Notice>
        )}

        {tasks?.length === 0 && (
          <Notice kind="info">
            {filtered
              ? "No task matches these filters."
              : "No tasks yet. Create your first one above."}
          </Notice>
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
