import fs from "fs/promises";
import path from "path";
import type { StorageProvider } from "../storageProvider";

interface LocalConfig {
  uploadDir: string;
}

export class LocalStorageProvider implements StorageProvider {
  name = "local";
  private uploadDir: string;

  constructor(config: LocalConfig) {
    this.uploadDir = config.uploadDir;
  }

  async upload(buffer: Buffer, mimeType: string, filename?: string): Promise<string> {
    // Generar nombre único
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const ext = mimeType === "application/pdf" ? "pdf" : 
                mimeType === "image/png" ? "png" :
                mimeType === "image/gif" ? "gif" : "jpg";
    const finalFilename = filename || `receipt_${timestamp}_${random}.${ext}`;

    // Crear directorio si no existe
    const uploadPath = path.join(process.cwd(), "public", this.uploadDir);
    await fs.mkdir(uploadPath, { recursive: true });

    // Guardar archivo
    const filepath = path.join(uploadPath, finalFilename);
    await fs.writeFile(filepath, buffer);

    // Retornar URL pública
    return `/${this.uploadDir}/${finalFilename}`;
  }
}
