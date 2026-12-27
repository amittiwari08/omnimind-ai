import {
  earlierResults,
  MAX_CONTEXT_CHARS,
  stepPrompt,
} from './step-prompt.js';

const finished = (position: number, output: string) => ({
  position,
  title: `Title ${position}`,
  description: '',
  output,
});

describe('stepPrompt', () => {
  const base = {
    goal: 'Build a site',
    taskType: 'website',
    step: { position: 2, title: 'Design', description: 'Pick colours.' },
    totalSteps: 3,
    previous: [],
    feedback: [],
  };

  it('includes the goal and the step, and no empty sections', () => {
    const prompt = stepPrompt(base);

    expect(prompt).toContain('Build a site');
    expect(prompt).toContain('(2 of 3): Design\nPick colours.');
    expect(prompt).not.toContain('earlier steps');
    expect(prompt).not.toContain('reviewer');
  });

  it('adds earlier results and reviewer feedback', () => {
    const prompt = stepPrompt({
      ...base,
      previous: [finished(1, 'Audience: cooks')],
      feedback: ['No contrast check'],
    });

    expect(prompt).toContain('Step 1: Title 1\nAudience: cooks');
    expect(prompt).toContain('- No contrast check');
  });
});

describe('earlierResults', () => {
  it('keeps the newest result whole and cuts older ones', () => {
    const newest = 'n'.repeat(MAX_CONTEXT_CHARS - 10);
    const text = earlierResults([
      finished(1, 'first'),
      finished(2, 'o'.repeat(50)),
      finished(3, newest),
    ]);

    expect(text).toContain(newest);
    expect(text).toContain(`${'o'.repeat(10)}\n[cut]`);
    expect(text).toContain('Step 1: Title 1 (result left out)');
  });
});
