import { OcrProvider, OcrResult } from "../ocrProvider";

export interface GenericOcrConfig {
  url: string;
  apiKey?: string;
}

export class GenericOcrProvider implements OcrProvider {
  name = "generic";
  private url: string;
  private apiKey?: string;

  constructor(cfg: GenericOcrConfig) {
    this.url = cfg.url;
    this.apiKey = cfg.apiKey;
  }

  async extract(image: { imageUrl?: string; base64?: string; mimeType?: string; data?: string }): Promise<OcrResult> {
    const payload: any = {};
    if (image.imageUrl) payload.image_url = image.imageUrl;
    if (image.base64) payload.image_base64 = image.base64;
    // Allow posting raw data as fallback
    if (!payload.image_url && !payload.image_base64 && image.data) payload.data = image.data;

    const headers: any = { "Content-Type": "application/json" };
    if (this.apiKey) headers["Authorization"] = `Bearer ${this.apiKey}`;

    const res = await fetch(this.url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`OCR Generic provider error: ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    // Normalize response to a string OCR text if possible
    const ocrText =
      data?.text ?? data?.text_result ?? data?.textOutput ?? data?.result ?? data?.ocrText ?? null;
    return { ocrText, raw: data, imageUrl: image.imageUrl ?? null };
  }
}
