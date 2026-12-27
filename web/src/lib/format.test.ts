import { describe, expect, it } from "vitest";
import {
  fileNameFor,
  formatDuration,
  progressOf,
  shortModel,
} from "./format";

describe("format", () => {
  it.each([
    [400, "under 1 s"],
    [12_400, "12 s"],
    [59_700, "1 min 0 s"],
    [125_000, "2 min 5 s"],
  ])("shows %i ms as %s", (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });

  it("shortens model ids", () => {
    expect(shortModel("openai/gpt-oss-120b")).toBe("gpt-oss-120b");
    expect(shortModel("llama-3.1-8b-instant")).toBe("llama-3.1-8b-instant");
  });

  it("counts progress, also for no steps", () => {
    expect(
      progressOf([{ status: "completed" }, { status: "failed" }]),
    ).toEqual({ done: 1, total: 2, percent: 50 });
    expect(progressOf([]).percent).toBe(0);
  });

  it.each([
    ["Build a site!", "build-a-site.md"],
    ["एक वेबसाइट", /\.md$/],
    ["???", "result.md"],
  ])("names the file for %s", (goal, name) => {
    expect(fileNameFor(goal)).toMatch(name);
  });
});
