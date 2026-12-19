import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { checkSecret, createAuth, upsertUser } from "@/lib/auth";
import { setTestPassword, TEST_USER } from "./test-user";

export function loadEnv() {
  try {
    process.loadEnvFile(".env");
  } catch {
    // CI sets the environment directly
  }
  const { DATABASE_URL, BETTER_AUTH_SECRET } = process.env;
  if (!DATABASE_URL) throw new Error("Set DATABASE_URL (see .env.example) to run e2e tests.");
  return { databaseUrl: DATABASE_URL, secret: checkSecret(BETTER_AUTH_SECRET) };
}

// Runs once before the end-to-end tests: brings the database up to date and creates the test
// login with a fresh random password.
export default async function globalSetup() {
  const { databaseUrl, secret } = loadEnv();
  const password = `e2e-${randomUUID()}`;

  const pool = new Pool({ connectionString: databaseUrl });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: "drizzle" });
    await upsertUser(createAuth(db, { secret }), { ...TEST_USER, password });
  } finally {
    await pool.end();
  }
  setTestPassword(password);
}
