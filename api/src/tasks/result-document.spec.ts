import { resultDocument } from './result-document.js';
import type { TaskPlanRecord, TaskRecord } from './task.types.js';

describe('resultDocument', () => {
  it('puts the goal and every step in one document', () => {
    const text = resultDocument(
      { input: 'Write a menu' } as TaskRecord,
      {
        version: 2,
        steps: [
          { position: 1, title: 'Ideas', output: 'Soup\n' },
          { position: 2, title: 'Menu', output: 'Soup, bread' },
        ],
      } as TaskPlanRecord,
    );

    expect(text).toBe(
      '# Result\n\n**Goal:** Write a menu\n\n**Plan:** version 2, 2 steps\n\n' +
        '## 1. Ideas\n\nSoup\n\n## 2. Menu\n\nSoup, bread\n',
    );
  });
});
