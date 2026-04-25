/**
 * Minimal server-side HTML sanitizer.
 * Strips all HTML tags and normalizes whitespace.
 * For rich-text rendering, swap this with the `sanitize-html` package.
 */
export function stripHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

/** Cap a string to `maxLen` characters. */
export function cap(input: string, maxLen: number): string {
  return input.length > maxLen ? input.slice(0, maxLen) : input;
}
