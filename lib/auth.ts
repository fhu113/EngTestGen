import { NextRequest } from "next/server";

export function assertAdmin(request: NextRequest) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("Missing ADMIN_PASSWORD");
  }
  const provided =
    request.headers.get("x-admin-password") ||
    request.nextUrl.searchParams.get("admin_password");
  if (!provided || provided !== adminPassword) {
    return false;
  }
  return true;
}
