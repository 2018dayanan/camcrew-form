import { NextResponse, type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { MAX_JSON_BODY_BYTES, env } from "@/lib/env";
import { readClientIp } from "@/lib/sanitize";

export const NO_STORE = { "Cache-Control": "no-store" } as const;

export function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { ...NO_STORE, ...headers },
  });
}

export function jsonError(
  message: string,
  status = 400,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): NextResponse {
  return jsonResponse({ error: message, ...extra }, status, headers);
}

export function tooManyRequests(retryAfter: number): NextResponse {
  return jsonError(
    "Too many requests. Please try again later.",
    429,
    {},
    { "Retry-After": String(Math.max(1, retryAfter)) },
  );
}

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse };

export async function readJsonBody(req: NextRequest): Promise<JsonBodyResult> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_JSON_BODY_BYTES) {
    return { ok: false, response: jsonError("Request body is too large", 413) };
  }

  let text: string;
  try {
    text = await req.text();
  } catch {
    return { ok: false, response: jsonError("Could not read request body", 400) };
  }

  if (text.length > MAX_JSON_BODY_BYTES) {
    return { ok: false, response: jsonError("Request body is too large", 413) };
  }
  if (!text.trim()) return { ok: true, data: {} };

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, response: jsonError("Invalid JSON body", 400) };
  }
}

export function clientIp(req: NextRequest): string {
  return readClientIp(req.headers);
}

/**
 * CSRF defence: SameSite=strict cookie plus an Origin check on every mutating
 * request. Non-browser clients that send no Origin are allowed only when they
 * also send no cross-site fetch metadata.
 */
export function csrfError(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (method !== "POST" && method !== "PUT" && method !== "PATCH" && method !== "DELETE") {
    return null;
  }

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");

  if (origin) {
    if (env.allowedOrigins.includes(origin)) return null;
    try {
      if (host && new URL(origin).host === host) return null;
    } catch {
      // Malformed Origin header: fall through and block.
    }
    return jsonError("Cross-site request blocked", 403);
  }

  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site" || fetchSite === "same-site") {
    return jsonError("Cross-site request blocked", 403);
  }

  return null;
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: number }).code === 11000
  );
}

export function handleRouteError(error: unknown, context: string): NextResponse {
  // Never swallow Next.js control-flow errors (prerender bailout, redirect).
  unstable_rethrow(error);
  console.error(`[api] ${context} failed:`, error);
  const message =
    !env.isProd && error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";
  if (error instanceof Error && /buffering timed out|ECONNREFUSED|Server selection timed out/i.test(error.message)) {
    return jsonError("Database is not available. Please try again later.", 503);
  }
  return jsonError(message, 500);
}
