import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const PUBLIC_ACCOUNT_PATHS = new Set(["/account/login", "/account/register"]);
const PUBLIC_SELLER_PATHS = new Set(["/seller/login"]);
const PUBLIC_APP_PATHS = new Set(["/app/login"]);
const PUBLIC_MOBILE_PATHS = new Set(["/mobile/login"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = Boolean(getSessionCookie(request));

  if (pathname.startsWith("/account") && !PUBLIC_ACCOUNT_PATHS.has(pathname) && !hasCookie) {
    return NextResponse.redirect(new URL("/account/login", request.url));
  }

  if (pathname.startsWith("/seller") && !PUBLIC_SELLER_PATHS.has(pathname) && !hasCookie) {
    return NextResponse.redirect(new URL("/seller/login", request.url));
  }

  if (pathname.startsWith("/app") && !PUBLIC_APP_PATHS.has(pathname) && !hasCookie) {
    return NextResponse.redirect(new URL("/app/login", request.url));
  }

  if (pathname.startsWith("/mobile") && !PUBLIC_MOBILE_PATHS.has(pathname) && !hasCookie) {
    return NextResponse.redirect(new URL("/mobile/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/seller/:path*", "/app/:path*", "/mobile/:path*"],
};
