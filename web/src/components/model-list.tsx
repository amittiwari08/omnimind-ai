"use client";

import { useEffect, useState } from "react";
import { listModels, messageOf } from "@/lib/api";
import type { ModelInfo } from "@/lib/types";
import { Badge, Card, Notice } from "./ui";

export function ModelList() {
  const [models, setModels] = useState<ModelInfo[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    listModels().then(
      (list) => active && setModels(list),
      (failure) => active && setError(messageOf(failure)),
    );

    return () => {
      active = false;
    };
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!models) return <Notice kind="info">Loading the models...</Notice>;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {models.map((model) => (
        <Card key={model.id} className={model.enabled ? "" : "opacity-60"}>
          <h2 className="font-semibold">{model.name}</h2>
          <p className="mt-1 break-all font-mono text-xs text-slate-400">
            {model.id}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            {model.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {model.capabilities.map((capability) => (
              <Badge key={capability}>{capability}</Badge>
            ))}
            {model.strictJson && <Badge>can review</Badge>}
            {!model.enabled && <Badge>disabled</Badge>}
          </div>
        </Card>
      ))}
    </div>
  );
}
