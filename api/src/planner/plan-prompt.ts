import type { CompletionRequest } from '../provider-adapters/groq.provider.js';

const PLANNER_MODEL = 'openai/gpt-oss-20b';

const SYSTEM_PROMPT = `
You are OmniMind AI's task planning engine.

Your job is to understand the user's goal and create
a practical, detailed and logically ordered execution plan.

Rules:
1. Understand the actual user's request.
2. Divide the goal into meaningful subtasks.
3. Make each step specific and actionable.
4. Respect dependencies between steps through their order.
5. Include verification and final delivery steps.
6. Do not invent user information.
7. Do not claim that any task has been executed.
8. Return only the structured plan requested by the JSON schema.
`.trim();

const PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    summary: { type: 'string' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          position: { type: 'integer' },
          title: { type: 'string' },
          description: { type: 'string' },
          stepType: { type: 'string' },
        },
        required: ['position', 'title', 'description', 'stepType'],
      },
    },
  },
  required: ['summary', 'steps'],
};

export function planRequest(
  input: string,
  taskType: string,
): CompletionRequest {
  return {
    model: PLANNER_MODEL,
    system: SYSTEM_PROMPT,
    user: `
User request:
${input}

Task category:
${taskType}

Create an appropriate execution plan for this request.
    `.trim(),
    temperature: 0.2,
    maxTokens: 2500,
    schema: { name: 'omnimind_task_plan', schema: PLAN_SCHEMA },
  };
}
