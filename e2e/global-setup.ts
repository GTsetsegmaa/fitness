import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { createAuth, upsertUser } from "@/lib/auth";
import { TEST_USER } from "./test-user";

// Runs once before the end-to-end tests: brings the database up to date and makes sure the test
// login exists with a known password.
export default async function globalSetup() {
  try {
    process.loadEnvFile(".env");
  } catch {
    // CI sets the environment directly
  }
  const { DATABASE_URL, BETTER_AUTH_SECRET } = process.env;
  if (!DATABASE_URL || !BETTER_AUTH_SECRET) {
    throw new Error("Set DATABASE_URL and BETTER_AUTH_SECRET (see .env.example) to run e2e tests.");
  }

  const pool = new Pool({ connectionString: DATABASE_URL });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: "drizzle" });
    await upsertUser(createAuth(db, { secret: BETTER_AUTH_SECRET }), TEST_USER);
  } finally {
    await pool.end();
  }
}
