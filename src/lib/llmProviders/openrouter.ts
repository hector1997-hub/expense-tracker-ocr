import OpenAI from "openai";
import type { LlmProvider } from "../llmProvider";

interface OpenRouterConfig {
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export class OpenRouterLlmProvider implements LlmProvider {
  name = "openrouter";
  private client: OpenAI;
  private config: OpenRouterConfig;

  constructor(config: OpenRouterConfig) {
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": process.env.SITE_URL || "http://localhost:3000",
        "X-Title": "Expense Tracker OCR",
      },
    });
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
