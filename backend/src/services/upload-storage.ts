import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "node:fs";
import path from "node:path";
import { env } from "../config/env";

export interface UploadStorage {
  save(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: Buffer; contentType: string }>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
  getSignedUrl(key: string, expiresIn?: number): Promise<string>;
}

class LocalStorage implements UploadStorage {
  private baseDir: string;

  constructor() {
    this.baseDir = path.resolve(process.cwd(), env.UPLOAD_DIR);
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  private getPath(key: string): string {
    return path.join(this.baseDir, key);
  }

  async save(key: string, body: Buffer, contentType: string): Promise<void> {
    const filePath = this.getPath(key);
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, body);
  }

  async get(key: string): Promise<{ body: Buffer; contentType: string }> {
    const filePath = this.getPath(key);
    if (!fs.existsSync(filePath)) {
      throw new Error("File not found");
    }
    const body = fs.readFileSync(filePath);
    const ext = path.extname(key).toLowerCase();
    let contentType = "application/octet-stream";
    if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
    else if (ext === ".png") contentType = "image/png";
    else if (ext === ".webp") contentType = "image/webp";
    else if (ext === ".gif") contentType = "image/gif";
    else if (ext === ".pdf") contentType = "application/pdf";
    else if (ext === ".txt") contentType = "text/plain";
    else if (ext === ".csv") contentType = "text/csv";
    return { body, contentType };
  }

  async delete(key: string): Promise<void> {
    const filePath = this.getPath(key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  getPublicUrl(key: string): string {
    return `${env.APP_URL}/api/v1/uploads/${key}`;
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return this.getPublicUrl(key);
  }
}

class S3Storage implements UploadStorage {
  private client: S3Client;
  private bucket: string;
  private publicUrl: string;
  private forcePathStyle: boolean;

  constructor() {
    this.client = new S3Client({
      region: env.S3_REGION || "us-east-1",
      endpoint: env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
    });
    this.bucket = env.S3_BUCKET;
    this.publicUrl = env.S3_PUBLIC_URL;
    this.forcePathStyle = env.S3_FORCE_PATH_STYLE;
  }

  async save(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async get(key: string): Promise<{ body: Buffer; contentType: string }> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    const body = await this.streamToBuffer(response.Body as NodeJS.ReadableStream);
    return { body, contentType: response.ContentType || "application/octet-stream" };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  getPublicUrl(key: string): string {
    if (this.publicUrl) {
      return `${this.publicUrl.replace(/\/$/, "")}/${key}`;
    }
    if (this.forcePathStyle) {
      return `${env.S3_ENDPOINT}/${this.bucket}/${key}`;
    }
    return `https://${this.bucket}.s3.${env.S3_REGION}.amazonaws.com/${key}`;
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
      { expiresIn },
    );
  }

  private async streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
}

let storageInstance: UploadStorage | null = null;

export function getUploadStorage(): UploadStorage {
  if (storageInstance) return storageInstance;

  if (env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY) {
    storageInstance = new S3Storage();
  } else {
    storageInstance = new LocalStorage();
  }
  return storageInstance;
}

export function resetUploadStorage(): void {
  storageInstance = null;
}