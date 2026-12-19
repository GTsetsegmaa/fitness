// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, test } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import { accounts, authSessions, users } from "@/db/schema";
import { checkSecret, createAuth, upsertUser, type Auth } from "./auth";

// Each test gets a fresh in-memory Postgres with the real migrations, and a real Better Auth
// instance on top of it. Only the secret is made up (random per run).
let db: PgliteDatabase<typeof schema>;
let auth: Auth;

// Passwords are random per run: nothing password-shaped is written in the source (secret scanners
// flag those), and no test can pass by accident on a remembered value.
const newPassword = () => `pw-${randomUUID()}`;
const owner = { email: "me@example.com", name: "Me", password: newPassword() };

beforeEach(async () => {
  db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  auth = createAuth(db, { secret: randomUUID() + randomUUID() });
});

const signIn = (email: string, password: string) =>
  auth.api.signInEmail({ body: { email, password } });

describe("upsertUser", () => {
  test("creates a user who can sign in", async () => {
    expect(await upsertUser(auth, owner)).toBe("created");

    const result = await signIn(owner.email, owner.password);
    expect(result.user.email).toBe(owner.email);
    expect(result.token).toBeTruthy();
  });

  test("stores a hash, never the password", async () => {
    await upsertUser(auth, owner);
    const [account] = await db.select().from(accounts);
    expect(account.providerId).toBe("credential");
    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(owner.password);
  });

  test("running it again resets the password and logs out every session", async () => {
    await upsertUser(auth, owner);
    await signIn(owner.email, owner.password);
    expect(await db.select().from(authSessions)).toHaveLength(1);

    const changed = newPassword();
    expect(await upsertUser(auth, { ...owner, password: changed })).toBe("updated");

    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(authSessions)).toHaveLength(0);
    await expect(signIn(owner.email, owner.password)).rejects.toThrow();
    await expect(signIn(owner.email, changed)).resolves.toBeTruthy();
  });

  test("matches the email regardless of case", async () => {
    await upsertUser(auth, owner);
    expect(await upsertUser(auth, { ...owner, email: "ME@Example.com" })).toBe("updated");
    expect(await db.select().from(users)).toHaveLength(1);
  });

  test("rejects a short password", async () => {
    await expect(upsertUser(auth, { ...owner, password: "x".repeat(11) })).rejects.toThrow(
      /12 to 128 characters/,
    );
    expect(await db.select().from(users)).toHaveLength(0);
  });
});

describe("sign-in", () => {
  test("refuses a wrong password", async () => {
    await upsertUser(auth, owner);
    await expect(signIn(owner.email, newPassword())).rejects.toThrow();
  });

  test("refuses an unknown email", async () => {
    await expect(signIn("nobody@example.com", owner.password)).rejects.toThrow();
  });
});

describe("sign-up", () => {
  test("is turned off", async () => {
    await expect(
      auth.api.signUpEmail({
        body: { email: "stranger@example.com", name: "Stranger", password: newPassword() },
      }),
    ).rejects.toThrow();
    expect(await db.select().from(users)).toHaveLength(0);
  });
});

describe("checkSecret", () => {
  test("accepts 32+ random characters", () => {
    const secret = randomUUID() + randomUUID();
    expect(checkSecret(secret)).toBe(secret);
  });

  test("refuses a missing, short or placeholder secret", () => {
    expect(() => checkSecret(undefined)).toThrow(/not set/);
    expect(() => checkSecret("")).toThrow(/not set/);
    expect(() => checkSecret("x".repeat(31))).toThrow(/too short/);
    // The value in .env.example: long enough, but public.
    expect(() => checkSecret("change-me-to-32-or-more-random-characters")).toThrow(/placeholder/);
  });
});

describe("staying logged in", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const baseURL = "http://localhost:3000";

  // Drive Better Auth over HTTP, like the browser does, so we can see the cookies it sets.
  async function logInOverHttp(app: Auth) {
    const response = await app.handler(
      new Request(`${baseURL}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: baseURL },
        body: JSON.stringify({ email: owner.email, password: owner.password }),
      }),
    );
    expect(response.status).toBe(200);
    // "name=value; Max-Age=...; Path=/" -> "name=value"
    return response.headers.get("set-cookie")!.split(";")[0];
  }

  test("using the app pushes both the session and the cookie 30 days out", async () => {
    const app = createAuth(db, { secret: randomUUID() + randomUUID(), baseURL });
    await upsertUser(app, owner);
    const cookie = await logInOverHttp(app);

    // Pretend you logged in 2 days ago: 28 days left, and the last refresh was over a day ago.
    await db.update(authSessions).set({ expiresAt: new Date(Date.now() + 28 * DAY_MS) });

    // What <SessionRefresher> does on page load.
    const response = await app.handler(
      new Request(`${baseURL}/api/auth/get-session`, { headers: { cookie } }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/session_token=.*Max-Age=2592000/); // 30 days
    const [session] = await db.select().from(authSessions);
    expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * DAY_MS);
  });
});
