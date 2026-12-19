"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";

/**
 * Keeps you logged in while you keep using the app. Once per page load it asks
 * /api/auth/get-session for the session; at most once a day, that pushes the expiry (in the
 * database *and* the cookie) to 30 days from now. Server components can't do this: they can't
 * set cookies. Renders nothing. Logged out, the call just returns no session.
 */
const refreshSession = () => authClient.getSession(); // module-level, so it's the same every render

export function SessionRefresher({
  refresh = refreshSession,
}: {
  refresh?: () => Promise<unknown>;
}) {
  useEffect(() => {
    refresh().catch(() => {
      // Offline or the server is down: try again on the next page load.
    });
  }, [refresh]);
  return null;
}
