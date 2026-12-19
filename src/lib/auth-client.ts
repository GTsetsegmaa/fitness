import { createAuthClient } from "better-auth/react";

// Better Auth's browser client. It calls /api/auth/* on the same origin the page came from.
export const authClient = createAuthClient();
