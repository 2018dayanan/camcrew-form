import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

type AdminRole = "superadmin" | "admin";

const secretKey = new TextEncoder().encode(env.jwtSecret);

export interface AdminTokenPayload {
  sub: string;
  role: AdminRole;
  email: string;
  name: string;
}

export async function signAdminToken(admin: {
  _id: unknown;
  name: string;
  email: string;
  userrole: AdminRole;
}): Promise<string> {
  return new SignJWT({
    role: admin.userrole,
    email: admin.email,
    name: admin.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(admin._id))
    .setIssuedAt()
    .setExpirationTime(env.jwtExpiresIn)
    .sign(secretKey);
}

export async function verifyAdminToken(
  token: string,
): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role === "superadmin" ? "superadmin" : "admin",
      email: typeof payload.email === "string" ? payload.email : "",
      name: typeof payload.name === "string" ? payload.name : "",
    };
  } catch {
    return null;
  }
}
