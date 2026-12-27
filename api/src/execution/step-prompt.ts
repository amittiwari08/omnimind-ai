export interface StepToRun {
  position: number;
  title: string;
  description: string;
}

export interface FinishedStep extends StepToRun {
  output: string;
}

export interface StepContext {
  goal: string;
  taskType: string;
  step: StepToRun;
  totalSteps: number;
  previous: FinishedStep[];
  // Why the last attempt was turned down.
  feedback: string[];
}

// Earlier results are cut to fit small token-per-minute limits.
export const MAX_CONTEXT_CHARS = 12_000;

export const STEP_SYSTEM_PROMPT = `
You are OmniMind AI's execution engine. You carry out one step of a larger plan.

Rules:
1. Produce the actual result of this step, not a description of how to do it.
2. Do only this step. Build on the earlier results and stay consistent with them.
3. You can only write text. You cannot run code, browse the web, open files or create images.
4. Never claim that you ran, tested, visited, measured or sent anything. If the step needs that, write exactly what the user should run or check and what to expect.
5. Do not invent facts, sources, quotes or numbers. Say what is unknown.
6. Answer in Markdown. Put code in fenced blocks with the file name above each block.
7. Start with the result itself, without an introduction.
`.trim();

// The newest results matter most, so they get their space first.
export function earlierResults(previous: FinishedStep[]): string {
  const parts: string[] = [];
  let left = MAX_CONTEXT_CHARS;

  for (const step of [...previous].reverse()) {
    if (left <= 0) {
      parts.unshift(`Step ${step.position}: ${step.title} (result left out)`);
      continue;
    }

    const cut = step.output.length > left;
    const text = cut ? `${step.output.slice(0, left)}\n[cut]` : step.output;

    left -= step.output.length;
    parts.unshift(`Step ${step.position}: ${step.title}\n${text}`);
  }

  return parts.join('\n\n');
}

export function stepPrompt(context: StepContext): string {
  const { goal, taskType, step, totalSteps, previous, feedback } = context;

  const sections = [
    `Overall goal:\n${goal}`,
    `Task category: ${taskType}`,
    previous.length > 0 &&
      `Results of earlier steps:\n${earlierResults(previous)}`,
    `Your step (${step.position} of ${totalSteps}): ${step.title}\n${step.description}`,
    feedback.length > 0 &&
      `A reviewer turned down the last attempt. Fix these problems:\n${feedback
        .map((finding) => `- ${finding}`)
        .join('\n')}`,
  ];

  return sections.filter(Boolean).join('\n\n');
}
