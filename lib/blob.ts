import { put } from "@vercel/blob";
import { isAllowedImageUrl } from "@/lib/image-policy.mjs";

/** Uploads an image and verifies that its public URL serves the image. */
export async function uploadFile(file: File, pathname: string, token: string): Promise<string> {
  const blob = await put(pathname, file, {
    access: "public",
    addRandomSuffix: true,
    contentType: file.type,
    token,
    abortSignal: AbortSignal.timeout(15_000),
  });

  if (!blob.url.startsWith("https://") || !isAllowedImageUrl(blob.url)) {
    throw new Error("Blob storage returned an unsupported public URL.");
  }

  const response = await fetch(blob.url, {
    cache: "no-store",
    headers: { Range: "bytes=0-0" },
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  const contentType = response.headers.get("content-type")?.split(";")[0].trim();
  await response.body?.cancel();
  if ((response.status !== 200 && response.status !== 206) || contentType !== file.type) {
    throw new Error("The uploaded image is not available from its public URL.");
  }

  return blob.url;
}
