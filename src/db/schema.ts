// The database schema: the source of truth for every table.
// After changing this file, run `npm run db:generate` to create a migration in drizzle/.
// See docs/data-model.md for the full planned model.
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------------------------
// Accounts and logins, owned by Better Auth (src/lib/auth.ts). Better Auth reads and writes these
// through its Drizzle adapter, so the columns follow its core schema: text ids it generates
// itself, and these exact field names. The SQL table names are ours (plural, snake_case); the
// adapter maps Better Auth's model names (user, session, account, verification) onto them.
// ---------------------------------------------------------------------------------------------

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(), // Better Auth stores it lowercased
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** One row per logged-in browser. The cookie holds the token. Not a workout: see `workouts`. */
export const authSessions = pgTable(
  "auth_sessions",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("auth_sessions_user_id_idx").on(table.userId)],
);

/** How a user logs in. For email + password: provider_id "credential" and the password hash. */
export const accounts = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    password: text(), // a salted scrypt hash, never the password itself
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

/** Short-lived tokens (email verification, password reset). Unused for now, but Better Auth needs it. */
export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export type User = typeof users.$inferSelect;

// ---------------------------------------------------------------------------------------------
// Training data
// ---------------------------------------------------------------------------------------------

export const exerciseKind = pgEnum("exercise_kind", ["strength", "cardio"]);

export const exercises = pgTable(
  "exercises",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    kind: exerciseKind().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // Case-insensitive uniqueness: "Bench Press" and "bench press" can't both exist.
    uniqueIndex("exercises_name_lower_idx").on(sql`lower(${table.name})`),
  ],
);

export type Exercise = typeof exercises.$inferSelect;
export type ExerciseKind = (typeof exerciseKind.enumValues)[number];
