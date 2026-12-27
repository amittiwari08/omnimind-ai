import { afterEach, describe, expect, it, vi } from "vitest";
import { createPlan, deleteTask, getTask, listTasks } from "./api";

function answer(status: number, body?: unknown) {
  const fetch = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("sends only the filters that are set", async () => {
    const fetch = answer(200, []);
    await listTasks({ search: "a b", status: "" });

    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/tasks\?limit=20&search=a\+b$/);
  });

  it("shows the reasons the API gives", async () => {
    answer(502, { message: "Plan failed.", findings: ["No steps."] });

    await expect(createPlan("1", "ai")).rejects.toMatchObject({
      message: "Plan failed. No steps.",
      status: 502,
    });
  });

  it("accepts an answer without a body", async () => {
    answer(204);
    await expect(deleteTask("1")).resolves.toBeUndefined();
  });

  it("explains when the API is not reachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError()));

    await expect(getTask("1")).rejects.toMatchObject({ status: 0 });
  });
});
