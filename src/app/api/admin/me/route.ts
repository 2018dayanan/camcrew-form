import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { handleRouteError, jsonError, jsonResponse } from "@/lib/api";
import { getAdminById, serializeAdmin, verifyAdminToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(env.cookieName)?.value;
    const payload = token ? await verifyAdminToken(token) : null;
    if (!payload) return jsonError("Unauthorized", 401);

    const admin = await getAdminById(payload.sub);
    if (!admin) return jsonError("Unauthorized", 401);

    return jsonResponse({ admin: serializeAdmin(admin) });
  } catch (error) {
    return handleRouteError(error, "current admin");
  }
}
