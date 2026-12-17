import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { env } from "@/lib/env";
import {
  clientIp,
  csrfError,
  handleRouteError,
  isDuplicateKeyError,
  jsonError,
  jsonResponse,
  readJsonBody,
  tooManyRequests,
} from "@/lib/api";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { getAdminById, verifyAdminToken } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rateLimit";
import { sanitizePayload } from "@/lib/sanitize";
import { serializeUser } from "@/lib/serialize";
import { buildUserFilter, filtersFromSearchParams } from "@/lib/usersQuery";
import {
  adminUserCreateSchema,
  fieldErrors,
  firstError,
  publicUserCreateSchema,
} from "@/lib/validators";
import { User } from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    const csrf = csrfError(req);
    if (csrf) return csrf;

    const ip = clientIp(req);

    // An authenticated admin may create a user with status and notes.
    // Everyone else goes through the public, rate limited path.
    const token = req.cookies.get(env.cookieName)?.value;
    const payload = token ? await verifyAdminToken(token) : null;
    const admin = payload ? await getAdminById(payload.sub) : null;

    if (!admin) {
      const limit = await rateLimit(
        `form:${ip}`,
        env.formRateMax,
        env.formRateWindowSec,
      );
      if (!limit.ok) return tooManyRequests(limit.retryAfter);
    }

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;

    const clean = sanitizePayload(body.data);
    if (typeof clean !== "object" || clean === null || Array.isArray(clean)) {
      return jsonError("Invalid submission", 400);
    }
    const record = clean as Record<string, unknown>;

    // Honeypot: bots fill the hidden field. Pretend success, save nothing.
    const trap = typeof record.website === "string" ? record.website.trim() : "";
    if (!admin && trap) return jsonResponse({ ok: true, id: null }, 200);

    const parsed = admin
      ? adminUserCreateSchema.safeParse(record)
      : publicUserCreateSchema.safeParse(record);
    if (!parsed.success) {
      return jsonError(firstError(parsed.error), 422, {
        fields: fieldErrors(parsed.error),
      });
    }

    const data = parsed.data;
    await connectDB();
    const created = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      phone: data.phone,
      description: data.description,
      gender: data.gender,
      age: data.age,
      city: data.city,
      specialty: data.specialty,
      experienceYears: data.experienceYears,
      equipment: data.equipment,
      portfolioUrl: data.portfolioUrl,
      availability: data.availability,
      consent: true,
      status: admin && "status" in data ? (data.status ?? "new") : "new",
      adminNotes: admin && "adminNotes" in data ? data.adminNotes : undefined,
      segment: data.segment,
      scriptId: data.scriptId,
      videoPublicLink: data.videoPublicLink,
    });

    if (admin) {
      await logAudit({
        actorId: payload?.sub,
        actorEmail: admin.email,
        action: "user.create",
        targetType: "user",
        targetId: String(created._id),
        details: { email: created.email },
        ip,
      });
    }

    return jsonResponse(
      { ok: true, id: String(created._id), user: serializeUser(created) },
      201,
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError(
        "This email is already registered. Use another email or contact us.",
        409,
        { code: "EMAIL_TAKEN" },
      );
    }
    return handleRouteError(error, "create user");
  }
}

export async function GET(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const url = new URL(req.url);
    const { filters, page, limit } = filtersFromSearchParams(url.searchParams);
    const filter = buildUserFilter(filters);

    await connectDB();
    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return jsonResponse({
      users: users.map(serializeUser),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return handleRouteError(error, "list users");
  }
}
