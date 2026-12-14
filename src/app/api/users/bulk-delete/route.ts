import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import {
  clientIp,
  handleRouteError,
  jsonError,
  jsonResponse,
  readJsonBody,
} from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { sanitizePayload } from "@/lib/sanitize";
import { bulkDeleteSchema, fieldErrors, firstError } from "@/lib/validators";
import { User } from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = bulkDeleteSchema.safeParse(sanitizePayload(body.data));
    if (!parsed.success) {
      return jsonError(firstError(parsed.error), 422, {
        fields: fieldErrors(parsed.error),
      });
    }

    await connectDB();
    const result = await User.deleteMany({ _id: { $in: parsed.data.ids } });

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "user.bulk_delete",
      targetType: "user",
      details: { requested: parsed.data.ids.length, deleted: result.deletedCount },
      ip: clientIp(req),
    });

    return jsonResponse({ ok: true, deleted: result.deletedCount });
  } catch (error) {
    return handleRouteError(error, "bulk delete users");
  }
}
