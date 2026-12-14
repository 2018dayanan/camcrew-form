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
import { hashPassword, serializeAdmin } from "@/lib/auth";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { sanitizePayload } from "@/lib/sanitize";
import { adminCreateSchema, fieldErrors, firstError } from "@/lib/validators";
import { Admin } from "@/models/Admin";

export async function GET(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req, { role: "superadmin" });
    if (isGuardError(guard)) return guard.response;

    await connectDB();
    const admins = await Admin.find({})
      .select("name email userrole createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return jsonResponse({ admins: admins.map(serializeAdmin) });
  } catch (error) {
    return handleRouteError(error, "list admins");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req, { role: "superadmin" });
    if (isGuardError(guard)) return guard.response;

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = adminCreateSchema.safeParse(sanitizePayload(body.data));
    if (!parsed.success) {
      return jsonError(firstError(parsed.error), 422, {
        fields: fieldErrors(parsed.error),
      });
    }

    const email = parsed.data.email.toLowerCase();
    const hashpass = await hashPassword(parsed.data.password);

    await connectDB();
    const created = await Admin.create({
      name: parsed.data.name,
      email,
      hashpass,
      userrole: parsed.data.userrole ?? "admin",
    });

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "admin.create",
      targetType: "admin",
      targetId: String(created._id),
      details: { email, role: created.userrole },
      ip: clientIp(req),
    });

    return jsonResponse({ admin: serializeAdmin(created) }, 201);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError("An admin with this email already exists", 409);
    }
    return handleRouteError(error, "create admin");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req, { role: "superadmin" });
    if (isGuardError(guard)) return guard.response;

    const id = new URL(req.url).searchParams.get("id") ?? "";
    if (!isValidObjectId(id)) return jsonError("Admin not found", 404);
    if (id === guard.admin.id) {
      return jsonError("You cannot delete your own account", 400);
    }

    await connectDB();
    const target = await Admin.findById(id).lean();
    if (!target) return jsonError("Admin not found", 404);

    if (target.userrole === "superadmin") {
      const superadmins = await Admin.countDocuments({ userrole: "superadmin" });
      if (superadmins <= 1) {
        return jsonError("At least one superadmin must remain", 400);
      }
    }

    await Admin.findByIdAndDelete(id);

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "admin.delete",
      targetType: "admin",
      targetId: id,
      details: { email: target.email, role: target.userrole },
      ip: clientIp(req),
    });

    return jsonResponse({ ok: true, id });
  } catch (error) {
    return handleRouteError(error, "delete admin");
  }
}
