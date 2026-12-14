const HTML_TAG = /<[^>]*>/g;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Remove HTML tags, angle brackets and control characters; trim and cap length. */
export function sanitizeString(value: unknown, maxLength = 2000): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\0/g, "")
    .replace(CONTROL_CHARS, "")
    .replace(HTML_TAG, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Drop Mongo operator keys (`$...`) and dotted paths, then sanitize every
 * string value. Passwords are left untouched so the hash matches what the
 * admin typed.
 */
export function sanitizePayload<T>(input: T, depth = 0): T {
  if (depth > 6) return input;

  if (Array.isArray(input)) {
    return input
      .slice(0, 200)
      .map((item) => sanitizePayload(item, depth + 1)) as unknown as T;
  }

  if (!isPlainObject(input)) return input;

  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (key.startsWith("$") || key.includes(".")) continue;
    if (key === "password") {
      output[key] = typeof value === "string" ? value.slice(0, 200) : value;
      continue;
    }
    if (typeof value === "string") {
      output[key] = sanitizeString(value, 5000);
      continue;
    }
    output[key] = sanitizePayload(value, depth + 1);
  }
  return output as T;
}

/** Safely read the client IP from proxy headers. */
export function readClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const raw = forwarded ? forwarded.split(",")[0] : headers.get("x-real-ip") ?? "";
  const candidate = raw.trim().slice(0, 64);
  if (!candidate) return "unknown";
  // Accept IPv4, IPv6 (with optional port / brackets) only.
  return /^[0-9a-fA-F:.[\]-]+$/.test(candidate) ? candidate : "unknown";
}
