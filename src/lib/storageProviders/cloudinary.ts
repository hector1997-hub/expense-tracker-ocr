import { v2 as cloudinary } from "cloudinary";
import type { StorageProvider } from "../storageProvider";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export class CloudinaryStorageProvider implements StorageProvider {
  name = "cloudinary";
  
  constructor(config: CloudinaryConfig) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
    });
  }

  async upload(buffer: Buffer, mimeType: string): Promise<string> {
    const base64 = buffer.toString("base64");
    const dataUri = `data:${mimeType};base64,${base64}`;
    const resourceType = mimeType === "application/pdf" ? "raw" : "image";

    const result = await cloudinary.uploader.upload(dataUri, {
      folder: "expense-tracker/receipts",
      resource_type: resourceType,
    });

    return result.secure_url;
  }
}
