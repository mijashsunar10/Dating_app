import { NextResponse, type NextRequest } from "next/server";

// Pages that need a signed-in user. This only checks that a session cookie exists, to redirect early;
// every page and action still checks the session properly on the server.
const protectedPaths = ["/profile", "/discover", "/matches", "/chat", "/premium", "/admin"];
const SESSION_COOKIE = "amora_session";

export function proxy(request: NextRequest) {
  if (!process.env.DATABASE_URL) return NextResponse.next();
  const path = request.nextUrl.pathname;
  if (!request.cookies.has(SESSION_COOKIE) && protectedPaths.some((p) => path === p || path.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/profile/:path*", "/discover/:path*", "/matches/:path*", "/chat/:path*", "/premium/:path*", "/admin/:path*"],
};
