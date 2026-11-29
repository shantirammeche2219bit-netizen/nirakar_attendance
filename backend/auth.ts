import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Request, Response } from "express";
import { and, eq, gt } from "drizzle-orm";
import { attendanceAccounts, attendanceSessions, type AttendanceAccount } from "./drizzle/schema";
import { getDb } from "./db";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "nirakar_session";
const SESSION_DAYS = 14;

export function normalizeMobile(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\s()-]/g, "").trim();
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 10 || password.length > 128) throw new Error("Password must be 10–128 characters.");
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function digest(token: string) { return createHash("sha256").update(token).digest("hex"); }
function cookieValue(req: Request): string | null {
  const raw = req.headers.cookie ?? "";
  for (const part of raw.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join("="));
  }
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return null;
}

export function setSessionCookie(res: Response, token: string) {
  // The app is same-origin. `secure` must be disabled on localhost HTTP or the
  // browser silently drops the session cookie during development.
  const secure = process.env.NODE_ENV === "production";
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400_000 });
}
export function clearSessionCookie(res: Response) {
  const secure = process.env.NODE_ENV === "production";
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure, sameSite: "lax", path: "/" });
}

export async function createSession(accountId: number, res: Response): Promise<void> {
  const db = await getDb(); if (!db) throw new Error("Database unavailable");
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(attendanceSessions).values({ tokenHash: digest(token), accountId, expiresAt });
  setSessionCookie(res, token);
}

export async function getSessionAccount(req: Request): Promise<AttendanceAccount | null> {
  const token = cookieValue(req); if (!token || token.length > 256) return null;
  const db = await getDb(); if (!db) return null;
  const now = new Date();
  const rows = await db.select({ session: attendanceSessions, account: attendanceAccounts })
    .from(attendanceSessions).innerJoin(attendanceAccounts, eq(attendanceAccounts.id, attendanceSessions.accountId))
    .where(and(eq(attendanceSessions.tokenHash, digest(token)), gt(attendanceSessions.expiresAt, now), eq(attendanceAccounts.active, 1))).limit(1);
  return rows[0]?.account ?? null;
}

export async function revokeSession(req: Request): Promise<void> {
  const token = cookieValue(req); if (!token || token.length > 256) return;
  const db = await getDb(); if (!db) return;
  await db.delete(attendanceSessions).where(eq(attendanceSessions.tokenHash, digest(token)));
}
