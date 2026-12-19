import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

export type CurrentUser = { id: string; name: string; email: string };

/**
 * The logged-in user, checked against the database. Redirects to /login if there isn't one (no
 * cookie, an expired session, or one ended by a password reset).
 *
 * Call it in every component, server action and route handler that reads or changes your data,
 * close to the data: the proxy (src/proxy.ts) only checks that a cookie exists.
 * Reads the request headers, so call it inside a <Suspense> boundary.
 */
export async function requireUser(): Promise<CurrentUser> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  // Hand back only what pages need, never the session token.
  const { id, name, email } = session.user;
  return { id, name, email };
}
