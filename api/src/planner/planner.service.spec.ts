import { ModelSelectorService } from '../models/model-selector.service.js';
import type { GroqProvider } from '../provider-adapters/groq.provider.js';
import { TASK_TYPES } from '../tasks/task.types.js';
import { PlanEvaluatorService } from './plan-evaluator.service.js';
import { PlannerService } from './planner.service.js';

function plannerReturning(content: unknown) {
  const text = typeof content === 'string' ? content : JSON.stringify(content);

  return new PlannerService(
    {
      complete: () => Promise.resolve({ content: text, model: 'test' }),
    } as unknown as GroqProvider,
    new ModelSelectorService(),
  );
}

const step = (position: number, over = {}) => ({
  position,
  title: ` Step ${position} `,
  description: 'Do the work.',
  stepType: 'Analysis',
  ...over,
});

describe('PlannerService', () => {
  it.each(TASK_TYPES)('has a valid template for %s tasks', (taskType) => {
    const draft = plannerReturning('').createDraft('My goal', taskType);

    expect(new PlanEvaluatorService().evaluate(draft).status).toBe('passed');
  });

  it('does not share template objects between plans', () => {
    const planner = plannerReturning('');
    planner.createDraft('a', 'coding').steps[0].title = 'changed';

    expect(planner.createDraft('b', 'coding').steps[0].title).not.toBe(
      'changed',
    );
  });

  it('sorts, renumbers and cleans AI steps', async () => {
    const draft = await plannerReturning({
      summary: ' Plan ',
      steps: [step(7), step(2)],
    }).createAiDraft('goal', 'general');

    expect(draft).toEqual({
      summary: 'Plan',
      steps: [
        {
          position: 1,
          title: 'Step 2',
          description: 'Do the work.',
          stepType: 'analysis',
        },
        {
          position: 2,
          title: 'Step 7',
          description: 'Do the work.',
          stepType: 'analysis',
        },
      ],
    });
  });

  it.each([
    ['invalid JSON', '{'],
    ['a missing summary', { steps: [step(1)] }],
    ['no steps', { summary: 'x', steps: [] }],
    ['duplicate positions', { summary: 'x', steps: [step(1), step(1)] }],
    ['an empty title', { summary: 'x', steps: [step(1, { title: ' ' })] }],
    ['a bad step type', { summary: 'x', steps: [step(1, { stepType: '?' })] }],
  ])('rejects %s', async (_name, content) => {
    await expect(
      plannerReturning(content).createAiDraft('goal', 'general'),
    ).rejects.toMatchObject({ status: 502 });
  });
});
