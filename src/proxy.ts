import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { verifyAdminToken } from "@/lib/jwt";

const PUBLIC_API_PATHS = new Set<string>([
  "/api/admin/login",
  "/api/admin/logout",
]);

function unauthorized(): NextResponse {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

function forbidden(): NextResponse {
  return NextResponse.json(
    { error: "Forbidden" },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Next.js 16 replaced `middleware.ts` with `proxy.ts`. This file protects the
 * admin dashboard pages and every admin API route by verifying the JWT.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(env.cookieName)?.value;
  const payload = token ? await verifyAdminToken(token) : null;

  if (pathname === "/admin" || pathname === "/admin/") {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  if (pathname === "/admin/login") {
    if (payload) {
      return NextResponse.redirect(new URL("/admin/dashboard", req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/api")) {
    // Public endpoints: the camera operator form and the login/logout routes.
    if (pathname === "/api/users" && req.method === "POST") {
      return NextResponse.next();
    }
    if (PUBLIC_API_PATHS.has(pathname)) return NextResponse.next();

    if (!payload) return unauthorized();
    if (pathname.startsWith("/api/admins") && payload.role !== "superadmin") {
      return forbidden();
    }
    return NextResponse.next();
  }

  if (!payload) {
    const loginUrl = new URL("/admin/login", req.url);
    if (pathname !== "/admin/dashboard") loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin/dashboard/admins") && payload.role !== "superadmin") {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/login", "/admin/dashboard/:path*", "/api/:path*"],
};
