import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { handleRouteError, jsonResponse } from "@/lib/api";
import { guardAdminRequest, isGuardError } from "@/lib/guard";
import { User } from "@/models/User";

interface CountBucket {
  _id: string | null;
  count: number;
}

export async function GET(req: NextRequest) {
  try {
    const guard = await guardAdminRequest(req);
    if (isGuardError(guard)) return guard.response;

    await connectDB();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [total, newThisWeek, bySpecialty, byCity, byStatus] =
      await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ createdAt: { $gte: weekAgo } }),
        User.aggregate<CountBucket>([
          { $group: { _id: "$specialty", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        User.aggregate<CountBucket>([
          { $group: { _id: "$city", count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: 5 },
        ]),
        User.aggregate<CountBucket>([
          { $group: { _id: "$status", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
      ]);

    const toBuckets = (rows: CountBucket[]) =>
      rows.map((row) => ({ key: row._id ?? "unknown", count: row.count }));

    return jsonResponse({
      total,
      newThisWeek,
      bySpecialty: toBuckets(bySpecialty),
      byCity: toBuckets(byCity),
      byStatus: toBuckets(byStatus),
    });
  } catch (error) {
    return handleRouteError(error, "dashboard stats");
  }
}
