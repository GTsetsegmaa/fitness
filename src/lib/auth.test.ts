// @vitest-environment node
import { beforeEach, describe, expect, test } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import { accounts, authSessions, users } from "@/db/schema";
import { createAuth, upsertUser, type Auth } from "./auth";

// Each test gets a fresh in-memory Postgres with the real migrations, and a real Better Auth
// instance on top of it. Only the secret is fake.
let db: PgliteDatabase<typeof schema>;
let auth: Auth;

const owner = { email: "me@example.com", name: "Me", password: "correct horse battery" };

beforeEach(async () => {
  db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  auth = createAuth(db, { secret: "test-secret-at-least-32-characters-long" });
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

    const newPassword = "a brand new passphrase";
    expect(await upsertUser(auth, { ...owner, password: newPassword })).toBe("updated");

    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(authSessions)).toHaveLength(0);
    await expect(signIn(owner.email, owner.password)).rejects.toThrow();
    await expect(signIn(owner.email, newPassword)).resolves.toBeTruthy();
  });

  test("matches the email regardless of case", async () => {
    await upsertUser(auth, owner);
    expect(await upsertUser(auth, { ...owner, email: "ME@Example.com" })).toBe("updated");
    expect(await db.select().from(users)).toHaveLength(1);
  });

  test("rejects a short password", async () => {
    await expect(upsertUser(auth, { ...owner, password: "short" })).rejects.toThrow(
      /12 to 128 characters/,
    );
    expect(await db.select().from(users)).toHaveLength(0);
  });
});

describe("sign-in", () => {
  test("refuses a wrong password", async () => {
    await upsertUser(auth, owner);
    await expect(signIn(owner.email, "not the password!")).rejects.toThrow();
  });

  test("refuses an unknown email", async () => {
    await expect(signIn("nobody@example.com", owner.password)).rejects.toThrow();
  });
});

describe("sign-up", () => {
  test("is turned off", async () => {
    await expect(
      auth.api.signUpEmail({
        body: { email: "stranger@example.com", name: "Stranger", password: "letmein-please-123" },
      }),
    ).rejects.toThrow();
    expect(await db.select().from(users)).toHaveLength(0);
  });
});
