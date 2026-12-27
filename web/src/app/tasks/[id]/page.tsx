import type { Metadata } from "next";
import { Suspense } from "react";
import { TaskView } from "@/components/task-view";
import { Notice } from "@/components/ui";

export const metadata: Metadata = { title: "Task" };

export default function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  return (
    <Suspense fallback={<Notice kind="info">Loading the task...</Notice>}>
      {params.then(({ id }) => (
        <TaskView key={id} id={id} />
      ))}
    </Suspense>
  );
}
