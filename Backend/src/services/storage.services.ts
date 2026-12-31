import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import storage from "../lib/storage.js";
import { setting } from "../lib/settings.js";

import { AppError } from "../utils/AppError.js";
import fs from "fs/promises";
import path from "path";

const bucket = () => setting("R2_BUCKET")!;
const isDev = () => setting("NODE_ENV") !== "production";

// What Hina offers a mounted module (contract: ctx.files).
export type FileStore = {
  put(key: string, data: Uint8Array, contentType?: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
};
let host: FileStore | undefined;
export const useFileStore = (store: FileStore) => {
  host = store;
};

export async function uploadResumeFile(
  buffer: Buffer,
  filename: string
) {
  const key = `resumes/${filename}`;

  if (host) {
    await host.put(key, buffer, "application/pdf");
    return key;
  }

  // ✅ LOCAL STORAGE
  if (isDev()) {
    const uploadDir = path.join(process.cwd(), "uploads/resumes");

    await fs.mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, filename);

    await fs.writeFile(filePath, buffer);

    return `uploads/resumes/${filename}`;
  }

  // ☁️ R2 STORAGE
  await storage.send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: buffer,
      ContentType: "application/pdf",
    })
  );

  return key;
}

export async function deleteResumeFile(key: string) {
  if (host) return host.delete(key);
  if (isDev()) {
    const file = path.join(process.cwd(), "uploads/resumes", path.basename(key));
    await fs.rm(file, { force: true });
    return;
  }
  await storage.send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

// Every file a user uploaded is named "<userId>-<uuid>.pdf", including ones
// whose database row has already been deleted.
export async function deleteUserResumeFiles(userId: string) {
  const prefix = `${userId}-`;

  if (isDev()) {
    const uploadDir = path.join(process.cwd(), "uploads/resumes");
    const names = await fs.readdir(uploadDir).catch((error) => {
      if (error.code === "ENOENT") return [] as string[];
      throw error;
    });
    await Promise.all(
      names
        .filter((name) => name.startsWith(prefix))
        .map((name) => fs.rm(path.join(uploadDir, name), { force: true })),
    );
    return;
  }

  let token: string | undefined;
  do {
    const page = await storage.send(
      new ListObjectsV2Command({
        Bucket: bucket(),
        Prefix: `resumes/${prefix}`,
        ContinuationToken: token,
      }),
    );
    for (const object of page.Contents ?? []) {
      await storage.send(
        new DeleteObjectCommand({ Bucket: bucket(), Key: object.Key! }),
      );
    }
    token = page.NextContinuationToken;
  } while (token);
}

export async function generateSignedUrl(key: string) {
  // Hina's store has no links of its own, so the file travels in one.
  if (host) {
    const data = await host.get(key);
    if (!data) throw new AppError("This file no longer exists", 404, "NOT_FOUND");
    return `data:application/pdf;base64,${Buffer.from(data).toString("base64")}`;
  }

  // ✅ LOCAL FILE DOWNLOAD
  if (isDev()) {
    return `http://localhost:${setting("PORT") || 5000}/${key}`;
  }

  const command = new GetObjectCommand({
    Bucket: bucket(),
    Key: key,
  });

  const url = await getSignedUrl(storage, command, {
    expiresIn: 60 * 5,
  });

  return url;
}