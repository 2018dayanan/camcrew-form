import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { clientIp, csrfError, jsonError, tooManyRequests } from "@/lib/api";
import { getAdminById, serializeAdmin, verifyAdminToken, type SafeAdmin } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";

export type AdminGuardResult = { admin: SafeAdmin } | { response: NextResponse };

export function isGuardError(
  result: AdminGuardResult,
): result is { response: NextResponse } {
  return "response" in result;
}

/**
 * Shared protection for admin API routes:
 * CSRF check -> rate limit -> JWT verify -> database re-check -> role check.
 */
export async function guardAdminRequest(
  req: NextRequest,
  options: { role?: "superadmin" } = {},
): Promise<AdminGuardResult> {
  const csrf = csrfError(req);
  if (csrf) return { response: csrf };

  const ip = clientIp(req);
  const limit = await rateLimit(`api:${ip}`, env.apiRateMax, env.apiRateWindowSec);
  if (!limit.ok) return { response: tooManyRequests(limit.retryAfter) };

  const token = req.cookies.get(env.cookieName)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) return { response: jsonError("Unauthorized", 401) };

  const admin = await getAdminById(payload.sub);
  if (!admin) return { response: jsonError("Unauthorized", 401) };

  if (options.role === "superadmin" && admin.userrole !== "superadmin") {
    return { response: jsonError("Forbidden", 403) };
  }

  return { admin: serializeAdmin(admin) };
}
