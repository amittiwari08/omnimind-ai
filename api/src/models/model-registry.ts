export type Capability = 'reasoning' | 'writing' | 'fast';

export interface ModelInfo {
  id: string;
  name: string;
  provider: 'groq';
  // What the model is preferred for, best first.
  capabilities: Capability[];
  // Can be held to a strict JSON schema, which reviews and planning need.
  strictJson: boolean;
  // Accepts Groq's reasoning_effort setting.
  reasoning: boolean;
  description: string;
}

// Groq production models: https://console.groq.com/docs/models
export const MODELS: readonly ModelInfo[] = [
  {
    id: 'openai/gpt-oss-120b',
    name: 'GPT-OSS 120B',
    provider: 'groq',
    capabilities: ['reasoning', 'writing'],
    strictJson: true,
    reasoning: true,
    description: 'Largest model. Analysis, planning, code and checking.',
  },
  {
    id: 'openai/gpt-oss-20b',
    name: 'GPT-OSS 20B',
    provider: 'groq',
    capabilities: ['fast', 'reasoning'],
    strictJson: true,
    reasoning: true,
    description: 'Fast general model. Writes plans and reviews results.',
  },
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B',
    provider: 'groq',
    capabilities: ['writing', 'reasoning'],
    strictJson: false,
    reasoning: false,
    description: 'Clear long-form text: designs, reports and final delivery.',
  },
  {
    id: 'llama-3.1-8b-instant',
    name: 'Llama 3.1 8B',
    provider: 'groq',
    capabilities: ['fast'],
    strictJson: false,
    reasoning: false,
    description: 'Smallest model. Short, simple steps.',
  },
];
