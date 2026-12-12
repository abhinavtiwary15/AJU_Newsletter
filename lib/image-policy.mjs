export const imageSourceHosts = [
  "*.public.blob.vercel-storage.com",
  "*.vercel-storage.com",
];

export const imageUrlError = "Use an HTTPS Vercel Blob image URL or a local /uploads/ image path.";

/** @param {string} value */
export function isAllowedImageUrl(value) {
  try {
    if (value.startsWith("/uploads/")) {
      const url = new URL(value, "https://local.invalid");
      return url.pathname.startsWith("/uploads/") && url.pathname !== "/uploads/";
    }

    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username && !url.password &&
      imageSourceHosts.some((host) => url.hostname.endsWith(host.slice(1)));
  } catch {
    return false;
  }
}
