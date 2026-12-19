"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

/** Ends this browser's session (deletes it from the database and clears the cookie). */
export async function signOut() {
  const requestHeaders = await headers();
  try {
    await getAuth().api.signOut({ headers: requestHeaders });
  } catch (error) {
    // Already logged out (no valid session): nothing to end. Anything else is a real failure.
    if (!(error instanceof APIError)) throw error;
  }
  redirect("/login");
}
