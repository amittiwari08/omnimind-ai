import { MAX_INPUT_LENGTH, parseCreateTask } from './create-task.input.js';

describe('parseCreateTask', () => {
  it('trims the goal and defaults to the general type', () => {
    expect(parseCreateTask({ input: '  Plan a trip ' })).toEqual({
      input: 'Plan a trip',
      taskType: 'general',
    });
  });

  it.each([null, [], 'text', {}, { input: '  ' }, { input: 5 }])(
    'rejects %j',
    (payload) => {
      expect(() => parseCreateTask(payload)).toThrow();
    },
  );

  it('rejects an unknown task type', () => {
    expect(() => parseCreateTask({ input: 'x', taskType: 'video' })).toThrow(
      'taskType must be one of',
    );
  });

  it('rejects a goal that is too long', () => {
    expect(() =>
      parseCreateTask({ input: 'x'.repeat(MAX_INPUT_LENGTH + 1) }),
    ).toThrow('at most');
  });
});
