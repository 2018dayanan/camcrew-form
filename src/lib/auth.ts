import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { env } from "@/lib/env";
import { connectDB } from "@/lib/db";
import { Admin, type AdminRole, type IAdmin } from "@/models/Admin";

export { signAdminToken, verifyAdminToken } from "@/lib/jwt";
export type { AdminTokenPayload } from "@/lib/jwt";

/** bcrypt hash with a server-side pepper mixed into the password. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password + env.hashSecret, env.bcryptSaltRounds);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password + env.hashSecret, hash);
  } catch {
    return false;
  }
}

// Used to keep login timing similar when the email does not exist.
export const DUMMY_HASH =
  "$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW";

export type AdminRecord = IAdmin & { _id: unknown };

/** Re-check the admin in the database. A deleted admin loses access at once. */
export async function getAdminById(id: string): Promise<AdminRecord | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  return (await Admin.findById(id).lean()) as AdminRecord | null;
}

export interface SafeAdmin {
  id: string;
  name: string;
  email: string;
  userrole: AdminRole;
  createdAt: string;
}

export function serializeAdmin(admin: {
  _id: unknown;
  name: string;
  email: string;
  userrole: AdminRole;
  createdAt: Date | string;
}): SafeAdmin {
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    userrole: admin.userrole,
    createdAt: new Date(admin.createdAt).toISOString(),
  };
}

/** Parse "1d", "12h", "30m", "3600" into seconds. */
export function durationToSeconds(value: string): number {
  const match = /^(\d+)\s*(s|m|h|d)?$/i.exec(value.trim());
  if (!match) return 86400;
  const amount = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();
  const factor = unit === "d" ? 86400 : unit === "h" ? 3600 : unit === "m" ? 60 : 1;
  return Math.min(Math.max(amount * factor, 60), 60 * 60 * 24 * 30);
}

export function adminCookieOptions(
  maxAgeSeconds = durationToSeconds(env.jwtExpiresIn),
) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "strict" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
