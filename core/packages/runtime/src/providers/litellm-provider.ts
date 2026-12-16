import type { ProviderRuntimeContext } from "../types/context";
import { BaseProvider, type ProviderRequest, type ProviderResponse } from "./base-provider";

export interface LiteLLMProviderConfig {
  apiBase: string;
  apiKey: string;
  defaultModel?: string;
}

export class LiteLLMProvider extends BaseProvider {
  readonly name = "litellm";

  private apiBase: string;
  private apiKey: string;
  private defaultModel: string;

  constructor(config: LiteLLMProviderConfig) {
    super();
    this.apiBase = config.apiBase.replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.defaultModel = config.defaultModel ?? "gpt-3.5-turbo";
  }

  async generate(
    request: ProviderRequest,
    context: ProviderRuntimeContext,
  ): Promise<ProviderResponse> {
    const model = request.model || this.defaultModel;

    const response = await fetch(`${this.apiBase}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(request.systemPrompt ? [{ role: "system", content: request.systemPrompt }] : []),
          { role: "user", content: request.prompt },
        ],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 2048,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LiteLLM error: ${response.status} ${error}`);
    }

    const data = await response.json() as {
      choices: Array<{ message: { content: string } }>;
      usage?: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
      };
    };

    const output = data.choices[0]?.message?.content ?? "";

    return this.buildResponse("litellm", model, output);
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${this.apiBase}/v1/models`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`LiteLLM list models error: ${response.status}`);
    }

    const data = await response.json() as { data: Array<{ id: string }> };
    return data.data.map((m) => m.id);
  }
}

export function createLiteLLMProvider(config: LiteLLMProviderConfig): LiteLLMProvider {
  return new LiteLLMProvider(config);
}