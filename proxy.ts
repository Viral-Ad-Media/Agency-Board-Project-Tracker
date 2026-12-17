import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/invite",
  "/features",
  "/pricing",
  "/api",
];

// "/" is public too: logged-out visitors get the marketing landing page, and
// app/page.tsx renders the board instead once there is a verified session.
function isPublicPath(pathname: string) {
  return (
    pathname === "/" ||
    PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  );
}

export function proxy(request: NextRequest) {
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

// /api/* is excluded: those routes are public here and do their own session
// checks, and running them through the proxy would buffer request bodies at the
// 10MB proxyClientMaxBodySize default, truncating attachment uploads near the
// 10 MB limit and holding SSE streams open in the proxy layer.
export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
