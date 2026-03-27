import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check maintenance mode via cookie (set by admin config)
  const maintenanceMode = request.cookies.get("maintenance_mode")?.value;
  if (
    maintenanceMode === "true" &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/api/auth") &&
    pathname !== "/maintenance"
  ) {
    return NextResponse.rewrite(new URL("/maintenance", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
