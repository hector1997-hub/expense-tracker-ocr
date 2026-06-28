import type { OcrProvider, OcrResult } from "../ocrProvider";
import { getLlmProvider } from "../llmProvider";

export class LlmVisionOcrProvider implements OcrProvider {
  name = "llm-vision";

  async extract(image: {
    imageUrl?: string;
    base64?: string;
    mimeType?: string;
  }): Promise<OcrResult> {
    const llm = await getLlmProvider();

    // Construir el mensaje con la imagen
    let imageContent: any;

    if (image.base64) {
      // Usar base64 directamente
      imageContent = {
        type: "image_url",
        image_url: {
          url: `data:${image.mimeType || "image/jpeg"};base64,${image.base64}`,
        },
      };
    } else if (image.imageUrl) {
      // Usar URL pública
      imageContent = {
        type: "image_url",
        image_url: {
          url: image.imageUrl,
        },
      };
    } else {
      throw new Error("No image data provided (base64 or imageUrl required)");
    }

    const messages = [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Analiza esta imagen de un recibo o factura y extrae TODO el texto visible.
Lee cuidadosamente cada palabra, número y símbolo.
Incluye: nombres de productos, precios, totales, fechas, nombres de tiendas, direcciones.
Mantén el formato y estructura del texto original.
Si hay tablas, respeta las columnas.
Responde SOLO con el texto extraído, sin comentarios adicionales.`,
          },
          imageContent,
        ],
      },
    ];

    try {
      const response = await llm.chat(messages, { temperature: 0.1 });
      const ocrText = response.choices[0]?.message?.content?.trim() || "";

      return {
        ocrText,
        raw: response,
      };
    } catch (error: any) {
      console.error("LLM Vision OCR error:", error);
      throw new Error(`OCR failed: ${error.message}`);
    }
  }
}
