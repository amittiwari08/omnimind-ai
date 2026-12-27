import { TaskComposer } from "@/components/task-composer";
import { TaskList } from "@/components/task-list";

export default function Home() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Turn a goal into checked results
      </h1>
      <p className="mb-8 mt-3 max-w-2xl leading-7 text-slate-400">
        OmniMind plans the work, runs each step on a fitting model and has a
        second model review every result.
      </p>

      <TaskComposer />
      <TaskList />
    </>
  );
}
