export interface StorageProvider {
  name: string;
  upload(buffer: Buffer, mimeType: string, filename?: string): Promise<string | null>;
}

export async function getStorageProvider(): Promise<StorageProvider> {
  const provider = (process.env.STORAGE_PROVIDER || "disabled").toLowerCase();
  
  switch (provider) {
    case "cloudinary": {
      const { CloudinaryStorageProvider } = await import("./storageProviders/cloudinary");
      if (!process.env.CLOUDINARY_CLOUD_NAME) {
        console.warn("Cloudinary not configured, using disabled mode");
        return getDisabledProvider();
      }
      return new CloudinaryStorageProvider({
        cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
        apiKey: process.env.CLOUDINARY_API_KEY!,
        apiSecret: process.env.CLOUDINARY_API_SECRET!,
      });
    }
    
    case "local": {
      const { LocalStorageProvider } = await import("./storageProviders/local");
      return new LocalStorageProvider({
        uploadDir: process.env.LOCAL_UPLOAD_DIR || "uploads/receipts",
      });
    }
    
    case "disabled":
    default:
      if (provider !== "disabled") {
        console.warn("Storage provider not recognized: " + provider + ", using disabled");
      }
      return getDisabledProvider();
  }
}

function getDisabledProvider(): StorageProvider {
  return {
    name: "disabled",
    async upload() {
      console.log("Storage disabled - file not saved");
      return null;
    },
  };
}