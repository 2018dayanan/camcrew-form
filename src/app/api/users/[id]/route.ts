import type { NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import {
  clientIp,
  handleRouteError,
  isDuplicateKeyError,
  jsonError,
  jsonResponse,
  readJsonBody,
} from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { sanitizePayload } from "@/lib/sanitize";
import { serializeUser } from "@/lib/serialize";
import {
  adminUserUpdateSchema,
  fieldErrors,
  firstError,
} from "@/lib/validators";
import { User } from "@/models/User";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: RouteParams) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return jsonError("User not found", 404);

    await connectDB();
    const user = await User.findById(id).lean();
    if (!user) return jsonError("User not found", 404);

    return jsonResponse({ user: serializeUser(user) });
  } catch (error) {
    return handleRouteError(error, "get user");
  }
}

export async function PUT(req: NextRequest, ctx: RouteParams) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return jsonError("User not found", 404);

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = adminUserUpdateSchema.safeParse(sanitizePayload(body.data));
    if (!parsed.success) {
      return jsonError(firstError(parsed.error), 422, {
        fields: fieldErrors(parsed.error),
      });
    }

    const update: Record<string, unknown> = { ...parsed.data };
    if (typeof update.email === "string") {
      update.email = update.email.toLowerCase();
    }
    if (Object.keys(update).length === 0) {
      return jsonError("Nothing to update", 400);
    }

    await connectDB();
    const user = await User.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();
    if (!user) return jsonError("User not found", 404);

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "user.update",
      targetType: "user",
      targetId: id,
      details: { fields: Object.keys(update) },
      ip: clientIp(req),
    });

    return jsonResponse({ user: serializeUser(user) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError("Another user already uses this email", 409, {
        code: "EMAIL_TAKEN",
      });
    }
    return handleRouteError(error, "update user");
  }
}

export async function DELETE(req: NextRequest, ctx: RouteParams) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const { id } = await ctx.params;
    if (!isValidObjectId(id)) return jsonError("User not found", 404);

    await connectDB();
    const deleted = await User.findByIdAndDelete(id).lean();
    if (!deleted) return jsonError("User not found", 404);

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "user.delete",
      targetType: "user",
      targetId: id,
      details: { email: deleted.email, name: deleted.name },
      ip: clientIp(req),
    });

    return jsonResponse({ ok: true, id });
  } catch (error) {
    return handleRouteError(error, "delete user");
  }
}
