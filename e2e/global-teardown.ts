import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { users } from "@/db/schema";
import { loadEnv } from "./global-setup";
import { TEST_USER } from "./test-user";

// Runs once after the end-to-end tests: deletes the test login. Its sessions and password go with
// it (ON DELETE CASCADE), so the database is left as the tests found it.
export default async function globalTeardown() {
  const pool = new Pool({ connectionString: loadEnv().databaseUrl });
  try {
    await drizzle(pool).delete(users).where(eq(users.email, TEST_USER.email));
  } finally {
    await pool.end();
  }
}
