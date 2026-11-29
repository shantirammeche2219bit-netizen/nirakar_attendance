import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./drizzle/schema";
import type { InsertUser } from "./drizzle/schema";
import { users } from "./drizzle/schema";

const IDLE_TIMEOUT_MS = 240_000;
function createDatabase(uri: string) {
  const pool = mysql.createPool({ uri, connectionLimit: 10, maxIdle: 5, idleTimeout: IDLE_TIMEOUT_MS });
  return drizzle(pool, { schema, mode: "default" });
}
let database: ReturnType<typeof createDatabase> | null = null;
export async function getDb(): Promise<ReturnType<typeof createDatabase> | null> {
  if (!database && process.env.DATABASE_URL) database = createDatabase(process.env.DATABASE_URL);
  return database;
}

// Retained only so unused template OAuth modules remain type-correct; this custom
// app does not register or expose the starter OAuth routes.
export async function upsertUser(user: InsertUser): Promise<void> {
  const db = await getDb(); if (!db) throw new Error("Database unavailable");
  await db.insert(users).values({ openId: user.openId, name: user.name ?? null, email: user.email ?? null, loginMethod: user.loginMethod ?? null, role: user.role ?? "user" }).onDuplicateKeyUpdate({ set: { name: user.name ?? null, email: user.email ?? null, loginMethod: user.loginMethod ?? null } });
}
export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}
