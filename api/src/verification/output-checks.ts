export interface StepOutput {
  content: string;
  truncated: boolean;
}

const MIN_LENGTH = 40;

const REFUSAL =
  /^(i['’]?m sorry|i am sorry|sorry,|i can(no|['’])t (help|assist|do|complete)|as an ai\b)/i;

const PLACEHOLDER = /lorem ipsum|\[insert [^\]]+\]|\byour (text|code) here\b/i;

// Quick checks that need no model. Any finding means the output is rejected.
export function checkOutput({ content, truncated }: StepOutput): string[] {
  const text = content.trim();
  const findings: string[] = [];

  if (truncated) {
    findings.push('The answer was cut off. Write a shorter, complete result.');
  }

  if (text.length < MIN_LENGTH) {
    findings.push('The answer is empty or too short to be a result.');
  }

  if (REFUSAL.test(text)) {
    findings.push('The answer declines the step instead of doing it.');
  }

  if (PLACEHOLDER.test(text)) {
    findings.push('The answer contains placeholder text.');
  }

  if ((text.match(/^\s*```/gm) ?? []).length % 2 !== 0) {
    findings.push('A code block is not closed.');
  }

  return findings;
}
