import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getStorageProvider } from "@/lib/storageProvider";
import { prisma } from "@/lib/prisma";
import { getOcrProvider } from "@/lib/ocrProvider";
import { getLlmProvider } from "@/lib/llmProvider";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  // Validar que haya un LLM configurado
  const llmProvider = process.env.LLM_PROVIDER || "openai";
  if (llmProvider === "openai" && !process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY no configurada" }, { status: 500 });
  }
  if (llmProvider === "openrouter" && !process.env.OPENROUTER_API_KEY) {
    return NextResponse.json({ error: "OPENROUTER_API_KEY no configurada" }, { status: 500 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No se envio imagen" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const mimeType = file.type || (file.name?.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

    // Upload to configured storage provider
    let imageUrl: string | null = null;
    try {
      const storage = await getStorageProvider();
      imageUrl = await storage.upload(buffer, mimeType);
      if (imageUrl) {
        console.log(`SUCCESS: Archivo guardado con ${storage.name}: ${imageUrl}`);
      }
    } catch (err) {
      console.error("Storage upload error:", err);
    }

    // Get categories from database
    const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
    const categoryNames: string[] = categories.map((c: { name: string }) => c.name);

    // OCR with configurable OCR provider
    const ocrProvider = await getOcrProvider();
    const ocrResult = await ocrProvider.extract({ imageUrl: imageUrl ?? undefined, base64, mimeType });
    const ocrText = ocrResult.ocrText ?? "";

    // Use configurable LLM to parse OCR into structured data
    const llm = await getLlmProvider();
    const prompt = `Eres un asistente que transforma OCR en un JSON con la estructura { ocrText, amount, description, category, date }. Dado el siguiente texto OCR: "${ocrText.replace(/"/g, '\\"')}". Usa estas categorias: ${categoryNames.join(", ")} . Si no puedes extraer un campo, pon null. Responde SOLO con un JSON valido.`;
    const llmOutput = await llm.generate(prompt);

    let parsed;
    try {
      const jsonStr = llmOutput.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(jsonStr);
    } catch {
      return NextResponse.json({
        ocrText,
        amount: null,
        description: null,
        category: categoryNames[0] || "Otros",
        date: null,
        imageUrl,
      });
    }

    return NextResponse.json({
      ocrText: parsed.ocrText || ocrText,
      amount: parsed.amount || null,
      description: parsed.description || null,
      category: categoryNames.includes(parsed.category) ? parsed.category : categoryNames[0] || "Otros",
      date: parsed.date || null,
      imageUrl,
    });
  } catch (error) {
    console.error("OCR error:", error);
    return NextResponse.json({ error: "Error al procesar la imagen con OpenAI" }, { status: 500 });
  }
}
