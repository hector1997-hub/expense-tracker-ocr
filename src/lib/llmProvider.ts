export interface LlmProvider {
  name: string;
  generate(prompt: string, context?: string): Promise<string>;
  chat(messages: any[], options?: { tools?: any[]; temperature?: number }): Promise<any>;
}

export async function getLlmProvider(): Promise<LlmProvider> {
  const provider = (process.env.LLM_PROVIDER || "openai").toLowerCase();
  
  switch (provider) {
    case "openai": {
      const { OpenAiLlmProvider } = await import("./llmProviders/openai");
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) throw new Error("OPENAI_API_KEY no configurada");
      return new OpenAiLlmProvider({
        apiKey,
        model: process.env.OPENAI_MODEL || "gpt-4o",
        temperature: parseFloat(process.env.LLM_TEMPERATURE || "0.7"),
        maxTokens: parseInt(process.env.LLM_MAX_TOKENS || "1500"),
      });
    }
    
    case "openrouter": {
      const { OpenRouterLlmProvider } = await import("./llmProviders/openrouter");
      const apiKey = process.env.OPENROUTER_API_KEY;
      if (!apiKey) throw new Error("OPENROUTER_API_KEY no configurada");
      return new OpenRouterLlmProvider({
        apiKey,
        model: process.env.OPENROUTER_MODEL || "anthropic/claude-3.5-sonnet",
        temperature: parseFloat(process.env.LLM_TEMPERATURE || "0.7"),
        maxTokens: parseInt(process.env.LLM_MAX_TOKENS || "1500"),
      });
    }
    
    case "generic": {
      const { GenericLlmProvider } = await import("./llmProviders/generic");
      const apiKey = process.env.GENERIC_LLM_API_KEY;
      const baseUrl = process.env.GENERIC_LLM_BASE_URL;
      if (!apiKey || !baseUrl) {
        throw new Error("GENERIC_LLM_API_KEY y GENERIC_LLM_BASE_URL requeridas");
      }
      return new GenericLlmProvider({
        apiKey,
        baseUrl,
        model: process.env.GENERIC_LLM_MODEL || "gpt-3.5-turbo",
        temperature: parseFloat(process.env.LLM_TEMPERATURE || "0.7"),
        maxTokens: parseInt(process.env.LLM_MAX_TOKENS || "1500"),
      });
    }
    
    default:
      throw new Error(`LLM provider '${provider}' no soportado. Usa: openai, openrouter, generic`);
  }
}
