import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { env } from "@/lib/env";
import {
  clientIp,
  csrfError,
  handleRouteError,
  jsonError,
  jsonResponse,
  readJsonBody,
  tooManyRequests,
} from "@/lib/api";
import { logAudit } from "@/lib/audit";
import {
  adminCookieOptions,
  DUMMY_HASH,
  serializeAdmin,
  signAdminToken,
  verifyPassword,
} from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { sanitizePayload } from "@/lib/sanitize";
import { loginSchema } from "@/lib/validators";
import { Admin } from "@/models/Admin";

const INVALID = "Invalid credentials";

export async function POST(req: NextRequest) {
  try {
    const csrf = csrfError(req);
    if (csrf) return csrf;

    const ip = clientIp(req);
    const limit = await rateLimit(
      `login:${ip}`,
      env.loginRateMax,
      env.loginRateWindowSec,
    );
    if (!limit.ok) return tooManyRequests(limit.retryAfter);

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = loginSchema.safeParse(sanitizePayload(body.data));
    if (!parsed.success) return jsonError(INVALID, 401);

    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;

    await connectDB();
    const admin = await Admin.findOne({ email }).select("+hashpass").lean();

    // Always run a bcrypt comparison so a missing account takes similar time.
    const valid = await verifyPassword(password, admin?.hashpass ?? DUMMY_HASH);

    if (!admin || !valid) {
      if (admin) {
        const now = new Date();
        const lockExpired =
          !admin.lockUntil || new Date(admin.lockUntil).getTime() <= now.getTime();
        const attempts = (lockExpired ? 0 : admin.failedLoginAttempts || 0) + 1;
        const update: Record<string, unknown> = { failedLoginAttempts: attempts };
        if (attempts >= env.loginMaxAttempts) {
          update.lockUntil = new Date(now.getTime() + env.loginLockMs);
        }
        await Admin.updateOne({ _id: admin._id }, { $set: update });

        await logAudit({
          actorId: String(admin._id),
          actorEmail: admin.email,
          action: "admin.login_failed",
          ip,
          details: { attempts },
        });
      }
      return jsonError(INVALID, 401);
    }

    const now = new Date();
    if (admin.lockUntil && new Date(admin.lockUntil).getTime() > now.getTime()) {
      const retryAfter = Math.ceil(
        (new Date(admin.lockUntil).getTime() - now.getTime()) / 1000,
      );
      return jsonError(
        "Too many failed attempts. Try again later.",
        429,
        {},
        { "Retry-After": String(Math.max(1, retryAfter)) },
      );
    }

    await Admin.updateOne(
      { _id: admin._id },
      { $set: { failedLoginAttempts: 0, lockUntil: null } },
    );

    const token = await signAdminToken(admin);
    const response = jsonResponse({
      ok: true,
      admin: serializeAdmin(admin),
    });
    response.cookies.set({
      name: env.cookieName,
      value: token,
      ...adminCookieOptions(),
    });

    await logAudit({
      actorId: String(admin._id),
      actorEmail: admin.email,
      action: "admin.login",
      ip,
    });

    return response;
  } catch (error) {
    return handleRouteError(error, "admin login");
  }
}
