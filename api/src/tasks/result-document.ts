import type { TaskPlanRecord, TaskRecord } from './task.types.js';

// One Markdown document with everything a finished plan produced.
export function resultDocument(task: TaskRecord, plan: TaskPlanRecord): string {
  const sections = plan.steps.map(
    (step) =>
      `## ${step.position}. ${step.title}\n\n${(step.output ?? '').trim()}`,
  );

  return [
    '# Result',
    `**Goal:** ${task.input}`,
    `**Plan:** version ${plan.version}, ${plan.steps.length} steps`,
    ...sections,
  ]
    .join('\n\n')
    .concat('\n');
}
