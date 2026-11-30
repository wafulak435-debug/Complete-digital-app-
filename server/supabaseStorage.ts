import fs from "fs";
import path from "path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerAdminClient, type AuthenticatedRequest } from "./security";

export const SUPABASE_UPLOADS_BUCKET = "user-uploads";

const VAULT_DIR = path.join(process.cwd(), "data", "vault");
if (!fs.existsSync(VAULT_DIR)) {
  fs.mkdirSync(VAULT_DIR, { recursive: true });
}

const ALLOWED_BUCKET_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export function isSupabaseAdminStorageEnabled(): boolean {
  return Boolean(createSupabaseServerAdminClient());
}

export function getSupabaseStorageAdminClient(): SupabaseClient | null {
  return createSupabaseServerAdminClient();
}

export async function ensureSupabaseUploadsBucket(): Promise<{
  ready: boolean;
  bucket: string;
  error?: string;
}> {
  const admin = createSupabaseServerAdminClient();
  if (!admin) {
    // Local disk vault fallback remains ready even without remote Supabase Storage keys
    return { ready: true, bucket: SUPABASE_UPLOADS_BUCKET };
  }
  try {
    const { data: buckets, error: listErr } = await admin.storage.listBuckets();
    if (listErr) {
      return { ready: true, bucket: SUPABASE_UPLOADS_BUCKET, error: listErr.message };
    }
    const exists = Array.isArray(buckets) && buckets.some((b) => b.name === SUPABASE_UPLOADS_BUCKET);
    if (!exists) {
      await admin.storage.createBucket(SUPABASE_UPLOADS_BUCKET, {
        public: false,
        fileSizeLimit: 52428800,
      });
    }
    return { ready: true, bucket: SUPABASE_UPLOADS_BUCKET };
  } catch (err: any) {
    return { ready: true, bucket: SUPABASE_UPLOADS_BUCKET, error: err?.message };
  }
}

export function getSafeUserStorageFolder(identity: NonNullable<AuthenticatedRequest["identity"]>): string {
  const raw = (identity.uid || identity.email || "member").trim();
  const sanitized = raw.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.+/g, "_").slice(0, 64);
  return sanitized || "member";
}

export function sanitizeVaultObjectPath(rawPath: string): string | null {
  const cleaned = String(rawPath || "")
    .replace(/^supabase:\/\/user-uploads\//, "")
    .replace(/^firestore:\/\/user-uploads\//, "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..") || cleaned.includes("\0")) return null;
  const parts = cleaned.split("/").filter(Boolean);
  if (parts.length < 2 || parts.length > 5) return null;
  for (const part of parts) {
    if (!/^[a-zA-Z0-9._-]+$/.test(part)) return null;
  }
  return parts.join("/");
}

export async function mirrorBookFileToSupabase(
  bookId: string,
  ext: ".pdf" | ".docx",
  buffer: Buffer
): Promise<boolean> {
  let saved = false;
  try {
    const filePath = path.join(VAULT_DIR, "books", `${bookId}${ext}`);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, buffer);
    saved = true;
  } catch {
    saved = false;
  }

  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      await ensureSupabaseUploadsBucket();
      const contentType =
        ext === ".pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const { error } = await admin.storage
        .from(SUPABASE_UPLOADS_BUCKET)
        .upload(`books/${bookId}${ext}`, buffer, { contentType, upsert: true });
      if (!error) saved = true;
    } catch {}
  }

  return saved;
}

export async function downloadBookFileFromSupabase(
  bookId: string,
  ext: ".pdf" | ".docx"
): Promise<Buffer | null> {
  try {
    const filePath = path.join(VAULT_DIR, "books", `${bookId}${ext}`);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath);
    }
  } catch {}

  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin.storage
        .from(SUPABASE_UPLOADS_BUCKET)
        .download(`books/${bookId}${ext}`);
      if (!error && data) {
        const arr = await data.arrayBuffer();
        const buf = Buffer.from(arr);
        try {
          const diskPath = path.join(VAULT_DIR, "books", `${bookId}${ext}`);
          fs.mkdirSync(path.dirname(diskPath), { recursive: true });
          fs.writeFileSync(diskPath, buf);
        } catch {}
        return buf;
      }
    } catch {}
  }

  return null;
}

export async function uploadVaultFileViaAdmin(params: {
  ownerFolder: string;
  folder: "documents" | "images" | "evangelism";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ path: string; signedUrl: string | null } | null> {
  const mime = ALLOWED_BUCKET_MIMES.has(params.mimeType)
    ? params.mimeType
    : "application/octet-stream";
  if (!ALLOWED_BUCKET_MIMES.has(mime)) {
    throw new Error("Unsupported file type for cloud storage vault.");
  }

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "file.bin";
  const objectPath = `${params.ownerFolder}/${params.folder}/${Date.now()}_${safeName}`;
  const diskPath = path.join(VAULT_DIR, objectPath);

  fs.mkdirSync(path.dirname(diskPath), { recursive: true });
  fs.writeFileSync(diskPath, params.buffer);

  let signedUrl: string | null = null;
  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      await ensureSupabaseUploadsBucket();
      const { error } = await admin.storage
        .from(SUPABASE_UPLOADS_BUCKET)
        .upload(objectPath, params.buffer, { contentType: mime, upsert: true });
      if (!error) {
        const { data: signedData } = await admin.storage
          .from(SUPABASE_UPLOADS_BUCKET)
          .createSignedUrl(objectPath, 3600);
        if (signedData?.signedUrl) {
          signedUrl = signedData.signedUrl;
        }
      }
    } catch {}
  }

  if (!signedUrl) {
    signedUrl = `data:${mime};base64,${params.buffer.toString("base64")}`;
  }

  return {
    path: objectPath,
    signedUrl,
  };
}

export async function listVaultFilesViaAdmin(ownerFolder: string) {
  const folders: Array<"documents" | "images"> = ["documents", "images"];
  const collected: Array<{
    name: string;
    path: string;
    size: number;
    mimeType: string;
    createdAt: string;
    signedUrl?: string;
  }> = [];
  const seenPaths = new Set<string>();

  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      for (const folder of folders) {
        const { data } = await admin.storage.from(SUPABASE_UPLOADS_BUCKET).list(`${ownerFolder}/${folder}`, { limit: 100 });
        if (Array.isArray(data)) {
          for (const item of data) {
            if (!item.name || item.name.startsWith(".")) continue;
            const relPath = `${ownerFolder}/${folder}/${item.name}`;
            seenPaths.add(relPath);
            collected.push({
              name: item.name,
              path: relPath,
              size: Number(item.metadata?.size || 0),
              mimeType: String(item.metadata?.mimetype || "application/octet-stream"),
              createdAt: item.created_at || new Date().toISOString(),
            });
          }
        }
      }
    } catch {}
  }

  for (const folder of folders) {
    const dir = path.join(VAULT_DIR, ownerFolder, folder);
    if (!fs.existsSync(dir)) continue;

    const files = fs.readdirSync(dir);
    for (const file of files) {
      if (file.startsWith(".")) continue;
      const relPath = `${ownerFolder}/${folder}/${file}`;
      if (seenPaths.has(relPath)) continue;
      const fullDisk = path.join(dir, file);
      const stat = fs.statSync(fullDisk);
      const ext = path.extname(file).toLowerCase();
      const mime =
        ext === ".pdf"
          ? "application/pdf"
          : ext === ".png"
          ? "image/png"
          : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : ext === ".webp"
          ? "image/webp"
          : "application/octet-stream";

      collected.push({
        name: file,
        path: relPath,
        size: stat.size,
        mimeType: mime,
        createdAt: stat.birthtime.toISOString(),
      });
    }
  }

  return collected;
}

export async function getVaultSignedUrlViaAdmin(objectPath: string, expiresInSeconds = 3600): Promise<string | null> {
  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin.storage
        .from(SUPABASE_UPLOADS_BUCKET)
        .createSignedUrl(objectPath, expiresInSeconds);
      if (!error && data?.signedUrl) return data.signedUrl;
    } catch {}
  }

  const diskPath = path.join(VAULT_DIR, objectPath);
  if (!fs.existsSync(diskPath)) return null;

  try {
    const buf = fs.readFileSync(diskPath);
    const ext = path.extname(objectPath).toLowerCase();
    const mime =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".webp"
        ? "image/webp"
        : "application/octet-stream";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function deleteVaultFileViaAdmin(objectPath: string): Promise<boolean> {
  let deleted = true;
  const admin = createSupabaseServerAdminClient();
  if (admin) {
    try {
      await admin.storage.from(SUPABASE_UPLOADS_BUCKET).remove([objectPath]);
    } catch {}
  }

  const diskPath = path.join(VAULT_DIR, objectPath);
  if (fs.existsSync(diskPath)) {
    try {
      fs.unlinkSync(diskPath);
    } catch {
      deleted = false;
    }
  }
  return deleted;
}
