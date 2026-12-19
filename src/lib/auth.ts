// Authentication with Better Auth: email + password, one owner account, no public sign-up.
// The owner account is created (or its password reset) with `npm run user:create`.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import { accounts, authSessions, users, verifications } from "@/db/schema";

// Any Postgres database Drizzle can talk to: the real one (node-postgres) or PGlite in tests.
type AnyPgDb = PgDatabase<PgQueryResultHKT, Record<string, unknown>>;

type AuthConfig = {
  /** Signs session cookies. At least 32 random characters: `openssl rand -base64 32`. */
  secret: string;
  /** Where the app is served, e.g. https://fit.example.com. Requests from other origins are refused. */
  baseURL?: string;
};

const DAY = 60 * 60 * 24;

export function createAuth(db: AnyPgDb, { secret, baseURL }: AuthConfig) {
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: authSessions, account: accounts, verification: verifications },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true, // just me for now; opening sign-ups later is this one line
      minPasswordLength: 12,
    },
    session: {
      expiresIn: 30 * DAY, // stay logged in on the phone for a month
      updateAge: DAY, // ...counted from the last day you used the app
    },
    // Rate limiting is on in production by default; sign-in gets a stricter limit. Behind Caddy
    // the client's address comes from X-Forwarded-For, which Better Auth reads by default.
    telemetry: { enabled: false }, // off by default too; stated so it's obvious nothing is sent
    plugins: [nextCookies()], // lets server actions (like log out) set and clear the cookie
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

/**
 * The app's auth instance, created on first use (like `getDb()`), so `next build` and importing
 * this module never need a database or secrets.
 */
export function getAuth(): Auth {
  if (!auth) {
    const secret = checkSecret(process.env.BETTER_AUTH_SECRET);
    auth = createAuth(getDb(), { secret, baseURL: process.env.BETTER_AUTH_URL });
  }
  return auth;
}

/**
 * Refuses a missing, short or placeholder secret. The placeholder in .env.example is public, and
 * anyone who knows the secret can forge a login cookie.
 */
export function checkSecret(secret: string | undefined): string {
  const fix = "Generate one with `openssl rand -base64 32` and put it in .env (see .env.example).";
  if (!secret) throw new Error(`BETTER_AUTH_SECRET is not set. ${fix}`);
  if (secret.includes("change-me")) {
    throw new Error(`BETTER_AUTH_SECRET is still the placeholder from .env.example. ${fix}`);
  }
  if (secret.length < 32) {
    throw new Error(`BETTER_AUTH_SECRET is too short (needs 32+ characters). ${fix}`);
  }
  return secret;
}

/**
 * Creates the login for `email`, or resets its password if it already exists. Goes around the
 * disabled sign-up on purpose: only someone with database access (the CLI) can do this.
 */
export async function upsertUser(
  auth: Auth,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<"created" | "updated"> {
  const ctx = await auth.$context;
  const { minPasswordLength, maxPasswordLength } = ctx.password.config;
  if (password.length < minPasswordLength || password.length > maxPasswordLength) {
    throw new Error(
      `Password must be ${minPasswordLength} to ${maxPasswordLength} characters long.`,
    );
  }
  const hash = await ctx.password.hash(password);

  const existing = await ctx.internalAdapter.findUserByEmail(email, { includeAccounts: true });
  if (!existing) {
    const user = await ctx.internalAdapter.createUser(
      { email, name, emailVerified: true },
      { method: "admin" }, // where the account came from: created from the CLI, not sign-up
    );
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: hash,
    });
    return "created";
  }

  const userId = existing.user.id;
  const hasPassword = existing.accounts.some((a) => a.providerId === "credential");
  if (hasPassword) {
    await ctx.internalAdapter.updatePassword(userId, hash);
  } else {
    await ctx.internalAdapter.linkAccount({
      userId,
      providerId: "credential",
      accountId: userId,
      password: hash,
    });
  }
  // A new password logs out every browser that was logged in with the old one.
  await ctx.internalAdapter.deleteUserSessions(userId);
  return "updated";
}
