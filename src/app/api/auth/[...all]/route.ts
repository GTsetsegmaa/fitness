import { getAuth } from "@/lib/auth";

// Better Auth's HTTP endpoints, under /api/auth/*: the login form posts to /api/auth/sign-in/email.
// Going through HTTP (not a server action) is what turns on Better Auth's rate limiting, which
// slows down password guessing. /api/auth/sign-up exists but refuses: sign-up is disabled.
export async function GET(request: Request) {
  return getAuth().handler(request);
}

export async function POST(request: Request) {
  return getAuth().handler(request);
}
