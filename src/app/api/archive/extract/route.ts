import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { extractArchive, getArchiveMimeType, isArchiveFile } from "@/lib/archiveExtractor";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("archive") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No se envió archivo" }, { status: 400 });
    }

    if (!isArchiveFile(file.name, file.type)) {
      return NextResponse.json(
        { error: "El archivo no es un formato comprimido soportado (ZIP, RAR, 7Z, TAR.GZ)" },
        { status: 400 }
      );
    }

    const archiveType = getArchiveMimeType(file.name, file.type);
    if (!archiveType) {
      return NextResponse.json({ error: "No se pudo determinar el tipo de archivo" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const extractedFiles = await extractArchive(buffer, archiveType);

    if (extractedFiles.length === 0) {
      return NextResponse.json(
        { error: "No se encontraron imágenes o PDFs válidos dentro del archivo comprimido" },
        { status: 422 }
      );
    }

    const filesData = extractedFiles.map((f) => ({
      name: f.name,
      mimeType: f.mimeType,
      size: f.size,
      base64: f.buffer.toString("base64"),
    }));

    return NextResponse.json({
      success: true,
      files: filesData,
      count: filesData.length,
    });
  } catch (error: any) {
    console.error("Archive extraction error:", error);
    return NextResponse.json(
      { error: error.message || "Error al extraer el archivo comprimido" },
      { status: 500 }
    );
  }
}
