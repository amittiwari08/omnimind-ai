import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface GroqCall {
  model: string;
  kind: 'plan' | 'step' | 'review';
  prompt: string;
}

export type FakeAnswer = { status?: number; content?: string; hang?: boolean };

const GOOD_STEP = 'This is a complete result for the step, with enough detail.';

const DEFAULTS: Record<GroqCall['kind'], string> = {
  plan: JSON.stringify({
    summary: 'A short plan',
    steps: [1, 2].map((position) => ({
      position,
      title: `AI step ${position}`,
      description: 'Do it.',
      stepType: 'analysis',
    })),
  }),
  step: GOOD_STEP,
  review: JSON.stringify({ passed: true, score: 88, findings: [] }),
};

// Speaks enough of Groq's HTTP API to run the real client against it.
export class FakeGroq {
  calls: GroqCall[] = [];
  answer: (call: GroqCall) => FakeAnswer = () => ({});
  private server: Server;

  async start(): Promise<string> {
    this.server = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk) => (body += String(chunk)));
      request.on('end', () => {
        const { model, messages, response_format: format } = JSON.parse(body);
        const schema = format?.json_schema?.name;
        const call: GroqCall = {
          model,
          prompt: messages[1].content,
          kind:
            schema === 'omnimind_task_plan'
              ? 'plan'
              : schema === 'omnimind_review'
                ? 'review'
                : 'step',
        };
        this.calls.push(call);

        const { status = 200, content, hang } = this.answer(call);
        if (hang) return;

        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(
          JSON.stringify(
            status === 200
              ? {
                  model,
                  choices: [
                    {
                      finish_reason: 'stop',
                      message: { content: content ?? DEFAULTS[call.kind] },
                    },
                  ],
                }
              : { error: { message: 'failed' } },
          ),
        );
      });
    });

    await new Promise<void>((resolve) =>
      this.server.listen(0, '127.0.0.1', resolve),
    );

    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  reset(): void {
    this.calls = [];
    this.answer = () => ({});
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((resolve) => this.server.close(resolve));
  }
}
