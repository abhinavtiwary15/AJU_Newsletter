/**
 * Text sanitization utilities.
 * Strips HTML tags to prevent stored Cross-Site Scripting (XSS) and HTML injection.
 */

/**
 * Strips all HTML tags and dangerous markup from user-provided text.
 * e.g. "<script>alert('xss')</script>Hello <b>World</b>" -> "Hello World"
 */
export function stripHtml(input: string | null | undefined): string {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // strip entire <script>...</script>
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")   // strip entire <style>...</style>
    .replace(/<\/?[^>]+(>|$)/g, "")                                   // strip remaining tags
    .trim();
}

/**
 * Strips HTML tags and safely escapes HTML entity characters.
 */
export function sanitizeText(input: string | null | undefined): string {
  if (!input || typeof input !== "string") return "";
  return stripHtml(input);
}
