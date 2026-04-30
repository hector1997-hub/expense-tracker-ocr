export class OpenAiLlmProvider {
  name = "openai";
  private apiKey: string;
  constructor(cfg: { apiKey: string }) {
    this.apiKey = cfg.apiKey;
  }

  async generate(prompt: string, _context?: string): Promise<string> {
    // Use OpenAI Chat Completion endpoint for better results
    const url = "https://api.openai.com/v1/chat/completions";
    const body = {
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "Eres un asistente que genera respuestas estructuradas a partir de un prompt." },
        { role: "user", content: prompt },
      ],
      max_tokens: 1200,
      temperature: 0.15,
    };
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API error: ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim() ?? "";
    return text;
  }
}
