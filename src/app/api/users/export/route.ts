import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { clientIp, handleRouteError, NO_STORE } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { buildUserFilter, parseUserFilters } from "@/lib/usersQuery";
import { CSV_BOM, csvFileName, toCsv } from "@/lib/csv";
import { User } from "@/models/User";

const HEADERS = [
  "id",
  "name",
  "email",
  "phone",
  "city",
  "specialty",
  "age",
  "gender",
  "status",
  "availability",
  "experience_years",
  "equipment",
  "portfolio_url",
  "description",
  "admin_notes",
  "consent",
  "created_at",
];

export async function GET(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    const url = new URL(req.url);
    const filters = parseUserFilters(url.searchParams);
    const filter = buildUserFilter(filters);

    await connectDB();
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(20000).lean();

    const rows = users.map((user) => [
      String(user._id),
      user.name,
      user.email,
      user.phone,
      user.city,
      user.specialty,
      user.age,
      user.gender,
      user.status,
      user.availability,
      user.experienceYears ?? "",
      user.equipment ?? "",
      user.portfolioUrl ?? "",
      user.description,
      user.adminNotes ?? "",
      user.consent ? "yes" : "no",
      new Date(user.createdAt).toISOString(),
    ]);

    const csv = CSV_BOM + toCsv(HEADERS, rows);

    await logAudit({
      actorId: guard.admin.id,
      actorEmail: guard.admin.email,
      action: "user.export",
      targetType: "user",
      details: { count: users.length, filters },
      ip: clientIp(req),
    });

    return new Response(csv, {
      status: 200,
      headers: {
        ...NO_STORE,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${csvFileName("users")}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error, "export users");
  }
}
