import type { Metadata } from "next";
import { ModelList } from "@/components/model-list";

export const metadata: Metadata = { title: "Models" };

export default function ModelsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Models</h1>
      <p className="mb-8 mt-3 max-w-2xl leading-7 text-slate-400">
        The type of a step decides which model tries it first. If a result is
        turned down, the next model takes over.
      </p>
      <ModelList />
    </>
  );
}
