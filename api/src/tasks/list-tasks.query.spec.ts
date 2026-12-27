import { parseListTasks } from './list-tasks.query.js';

describe('parseListTasks', () => {
  it('uses defaults when nothing is given', () => {
    expect(parseListTasks({})).toMatchObject({ limit: 50, offset: 0 });
  });

  it('reads every filter', () => {
    expect(
      parseListTasks({
        status: 'planned',
        taskType: 'coding',
        search: ' api ',
        limit: '10',
        offset: '20',
      }),
    ).toEqual({
      status: 'planned',
      taskType: 'coding',
      search: 'api',
      limit: 10,
      offset: 20,
    });
  });

  it.each([
    { limit: '0' },
    { limit: '101' },
    { limit: 'ten' },
    { offset: '-1' },
    { status: 'lost' },
    { taskType: 'video' },
    { search: ['a', 'b'] },
  ])('rejects %j', (query) => {
    expect(() => parseListTasks(query)).toThrow();
  });
});
