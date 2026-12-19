import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Runs before every page. Sends anyone without a session cookie to /login.
//
// This is only a quick, optimistic check: it looks for the cookie but doesn't ask the database
// whether the session is still valid (that would slow down every request). The real check is
// `requireUser()` in src/lib/current-user.ts, which every page that shows data calls.
// See node_modules/next/dist/docs/01-app/02-guides/authentication.md, "Optimistic checks with Proxy".

const PUBLIC_PATHS = new Set(["/login"]);

export function proxy(request: NextRequest) {
  if (PUBLIC_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();

  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Better Auth's own endpoints, Next's build files and static files.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|svg|ico|webmanifest)$).*)"],
};
