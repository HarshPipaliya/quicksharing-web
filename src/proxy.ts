import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SIGNED_IN_COOKIE } from "@/lib/session-cookie";

/**
 * Keeps signed-out visitors off the dashboard before the page is rendered.
 * The cookie is only a "someone is signed in here" flag; the API still checks the real token on every request.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SIGNED_IN_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/?login=1", request.url));
}

export const config = { matcher: "/dashboard/:path*" };
