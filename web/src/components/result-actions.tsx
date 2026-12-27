"use client";

import { useState } from "react";
import { getResult, messageOf } from "@/lib/api";
import { fileNameFor } from "@/lib/format";
import { Button, Card, Notice } from "./ui";

export function ResultActions({ id, goal }: { id: string; goal: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function withResult(handle: (markdown: string) => Promise<string>) {
    setError("");
    setMessage("");

    try {
      setMessage(await handle((await getResult(id)).markdown));
    } catch (failure) {
      setError(messageOf(failure));
    }
  }

  const copy = async (markdown: string) => {
    await navigator.clipboard.writeText(markdown);
    return "Copied.";
  };

  const download = async (markdown: string) => {
    const url = URL.createObjectURL(
      new Blob([markdown], { type: "text/markdown" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = fileNameFor(goal);
    link.click();
    URL.revokeObjectURL(url);
    return "Downloaded.";
  };

  return (
    <Card className="border-emerald-400/20">
      <h2 className="font-semibold">The result is ready</h2>
      <p className="mt-1 text-sm leading-6 text-slate-400">
        Every step passed its review. AI can still be wrong, so check facts and
        run any code yourself before you rely on it.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => withResult(download)}>
          Download as Markdown
        </Button>
        <Button onClick={() => withResult(copy)}>Copy all</Button>
        <span role="status" className="text-sm text-slate-400">
          {message}
        </span>
      </div>

      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}
    </Card>
  );
}
