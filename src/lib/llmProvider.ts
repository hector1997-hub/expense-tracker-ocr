export interface LlmProvider {
  name: string;
  generate(prompt: string, context?: string): Promise<string>;
}

export async function getLlmProvider(): Promise<LlmProvider> {
  const provider = (process.env.LLM_PROVIDER || "openai").toLowerCase();
  switch (provider) {
    case "openai": {
      const { OpenAiLlmProvider } = await import("./llmProviders/openai");
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) throw new Error("OPENAI_API_KEY is not configured");
      return new OpenAiLlmProvider({ apiKey });
    }
    default:
      throw new Error(`LLM provider '${provider}' no soportado`);
  }
}
