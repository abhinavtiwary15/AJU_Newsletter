import { put } from "@vercel/blob";

/**
 * Uploads a File object to Vercel Blob storage and returns its public URL.
 *
 * @param file  - The File (or Blob) to upload.
 * @param pathname - Optional storage path/filename override. Defaults to the file's name.
 * @returns The public URL of the uploaded blob.
 *
 * @example
 * const url = await uploadFile(formData.get("image") as File);
 * // url → "https://xxx.public.blob.vercel-storage.com/my-image.png"
 */
export async function uploadFile(file: File, pathname?: string): Promise<string> {
  const blob = await put(pathname ?? file.name, file, {
    access: "public",
  });

  return blob.url;
}
