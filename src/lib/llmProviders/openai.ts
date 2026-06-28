import OpenAI from "openai";
import type { LlmProvider } from "../llmProvider";

interface OpenAiConfig {
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export class OpenAiLlmProvider implements LlmProvider {
  name = "openai";
  private client: OpenAI;
  private config: OpenAiConfig;

  constructor(config: OpenAiConfig) {
    this.config = config;
    this.client = new OpenAI({ apiKey: config.apiKey });
  }

  async generate(prompt: string, _context?: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.config.model,
      messages: [
        { role: "system", content: "Eres un asistente que genera respuestas estructuradas." },
        { role: "user", content: prompt },
      ],
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
    });
    return response.choices[0]?.message?.content?.trim() || "";
  }

  async chat(messages: any[], options?: { tools?: any[]; temperature?: number }): Promise<any> {
    return await this.client.chat.completions.create({
      model: this.config.model,
      messages,
      tools: options?.tools,
      tool_choice: options?.tools ? "auto" : undefined,
      temperature: options?.temperature ?? this.config.temperature,
      max_tokens: this.config.maxTokens,
    });
  }
}
