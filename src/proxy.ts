import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Mengalihkan pengunjung tanpa cookie sesi. Hanya pemeriksaan awal: keabsahan sesi dan peran
 * diperiksa `requireRole` di setiap halaman dan aksi.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/pengaturan/:path*", "/petugas/:path*", "/admin/:path*"],
};
