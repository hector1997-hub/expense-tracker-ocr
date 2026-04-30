import AdmZip from "adm-zip";

export interface ExtractedFile {
  name: string;
  buffer: Buffer;
  mimeType: string;
  size: number;
}

const SUPPORTED_EXTENSIONS: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".pdf": "application/pdf",
};

const ARCHIVE_EXTENSIONS: Record<string, string> = {
  ".zip": "application/zip",
  ".rar": "application/x-rar-compressed",
  ".7z": "application/x-7z-compressed",
  ".tar": "application/x-tar",
  ".gz": "application/gzip",
  ".tgz": "application/gzip",
};

function getExtension(filename: string): string {
  return filename.toLowerCase().match(/\.[^.]+$/)?.[0] ?? "";
}

function getMimeType(filename: string): string | null {
  return SUPPORTED_EXTENSIONS[getExtension(filename)] ?? null;
}

export function isArchiveFile(filename: string, mimeType?: string): boolean {
  if (mimeType && Object.values(ARCHIVE_EXTENSIONS).includes(mimeType)) return true;
  return getExtension(filename) in ARCHIVE_EXTENSIONS;
}

export function getArchiveMimeType(filename: string, mimeType?: string): string | null {
  if (mimeType && Object.values(ARCHIVE_EXTENSIONS).includes(mimeType)) return mimeType;
  return ARCHIVE_EXTENSIONS[getExtension(filename)] ?? null;
}

export async function extractArchive(
  buffer: Buffer,
  archiveType: string
): Promise<ExtractedFile[]> {
  const isZip =
    archiveType === "application/zip" ||
    archiveType === "application/x-zip-compressed" ||
    archiveType === "application/x-zip";

  if (!isZip) {
    const friendlyNames: Record<string, string> = {
      "application/x-rar-compressed": "RAR",
      "application/x-rar": "RAR",
      "application/x-7z-compressed": "7Z",
      "application/x-tar": "TAR",
      "application/gzip": "TAR.GZ",
    };
    const fmt = friendlyNames[archiveType] ?? archiveType;
    throw new Error(
      `El formato ${fmt} no está soportado directamente. Por favor convierte el archivo a ZIP e intenta de nuevo.`
    );
  }

  const zip = new AdmZip(buffer);
  const entries = zip.getEntries();
  const files: ExtractedFile[] = [];

  for (const entry of entries) {
    if (entry.isDirectory) continue;

    // Ignorar archivos ocultos o de sistema dentro del comprimido
    const basename = entry.entryName.split("/").pop() ?? "";
    if (basename.startsWith(".") || basename.startsWith("__MACOSX")) continue;

    const mimeType = getMimeType(entry.entryName);
    if (!mimeType) continue;

    files.push({
      name: basename,
      buffer: entry.getData(),
      mimeType,
      size: entry.header.size,
    });
  }

  return files;
}
