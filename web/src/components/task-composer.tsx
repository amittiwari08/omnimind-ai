"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createTask, messageOf } from "@/lib/api";
import { TASK_TYPES } from "@/lib/types";
import { Button, Notice } from "./ui";

export function TaskComposer() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [taskType, setTaskType] = useState("general");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!input.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      const task = await createTask(input.trim(), taskType);
      router.push(`/tasks/${task.id}`);
    } catch (failure) {
      setError(messageOf(failure));
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-white/10 bg-[#10141d] p-4 sm:p-6"
    >
      <label htmlFor="goal" className="block text-sm font-medium">
        What do you want to get done?
      </label>
      <textarea
        id="goal"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Example: Write the content and code for a one-page site for my bakery"
        rows={4}
        maxLength={10000}
        className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-[#090c12] p-4 text-base leading-6 outline-none placeholder:text-slate-500 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-400/20 sm:text-sm"
      />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <label className="text-sm text-slate-300">
          Task type
          <select
            value={taskType}
            onChange={(event) => setTaskType(event.target.value)}
            className="mt-2 block rounded-lg border border-white/10 bg-[#090c12] px-3 py-2 text-sm capitalize text-white"
          >
            {TASK_TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>

        <Button
          type="submit"
          variant="primary"
          disabled={!input.trim() || saving}
        >
          {saving ? "Creating..." : "Create task"}
        </Button>
      </div>

      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}
    </form>
  );
}
