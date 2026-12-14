import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { csrfError, jsonResponse } from "@/lib/api";

export async function POST(req: NextRequest) {
  const csrf = csrfError(req);
  if (csrf) return csrf;

  const response = jsonResponse({ ok: true });
  response.cookies.set({
    name: env.cookieName,
    value: "",
    httpOnly: true,
    secure: env.isProd,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
