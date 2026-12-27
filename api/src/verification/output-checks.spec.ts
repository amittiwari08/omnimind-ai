import { checkOutput } from './output-checks.js';

const good =
  'The site needs three pages: home, menu and contact, each with a header.';

describe('checkOutput', () => {
  it('accepts a normal result, with or without code', () => {
    expect(checkOutput({ content: good, truncated: false })).toEqual([]);
    expect(
      checkOutput({
        content: `${good}\n\`\`\`ts\nconst a = 1;\n\`\`\``,
        truncated: false,
      }),
    ).toEqual([]);
  });

  it.each([
    ['nothing', '  ', 'too short'],
    ['a refusal', `I'm sorry, but I can't do that. ${good}`, 'declines'],
    ['placeholder text', `${good} [insert name here]`, 'placeholder'],
    ['an open code block', `${good}\n\`\`\`ts\nconst a = 1;`, 'code block'],
  ])('rejects %s', (_name, content, finding) => {
    expect(checkOutput({ content, truncated: false }).join()).toContain(
      finding,
    );
  });

  it('rejects an answer that was cut off', () => {
    expect(checkOutput({ content: good, truncated: true })).toHaveLength(1);
  });
});
