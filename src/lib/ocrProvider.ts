export type OcrResult = {
  ocrText: string | null;
  raw?: any;
  imageUrl?: string | null;
};

export interface OcrProvider {
  name: string;
  extract(image: { imageUrl?: string; base64?: string; mimeType?: string; data?: string }): Promise<OcrResult>;
}

// Factory to instantiate the configured OCR provider
export async function getOcrProvider(): Promise<OcrProvider> {
  const provider = (process.env.OCR_PROVIDER || "llm").toLowerCase();
  
  switch (provider) {
    case "llm":
    case "llm-vision": {
      // Usar el LLM configurado (OpenAI, OpenRouter, etc.) con vision
      const { LlmVisionOcrProvider } = await import("./ocrProviders/llm-vision-ocr");
      return new LlmVisionOcrProvider();
    }
    case "generic": {
      const { GenericOcrProvider } = await import("./ocrProviders/generic-ocr");
      const url = process.env.OCR_API_URL;
      const apiKey = process.env.OCR_API_KEY;
      if (!url) throw new Error("OCR_API_URL is not configured");
      return new GenericOcrProvider({ url, apiKey });
    }
    default:
      throw new Error(`OCR provider '${provider}' no soportado. Usa: llm, generic`);
  }
}
