import { bigint, date, index, int, longtext, mysqlEnum, mysqlTable, mediumtext, timestamp, uniqueIndex, varchar, text } from "drizzle-orm/mysql-core";

// Retained for compatibility with the starter's existing migration. NIRAKAR's
// custom phone/password system uses the attendance tables below instead.
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"), email: varchar("email", { length: 320 }), loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(), updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(), lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const attendanceAccounts = mysqlTable("attendance_accounts", {
  id: int("id").autoincrement().primaryKey(), mobile: varchar("mobile", { length: 24 }).notNull().unique(), passwordHash: varchar("password_hash", { length: 256 }).notNull(),
  role: mysqlEnum("role", ["admin", "employee"]).notNull(), name: varchar("name", { length: 160 }).notNull(), designation: varchar("designation", { length: 120 }),
  active: int("active").default(1).notNull(), createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});
export const attendanceSessions = mysqlTable("attendance_sessions", {
  id: int("id").autoincrement().primaryKey(), tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(), accountId: int("account_id").notNull(), expiresAt: timestamp("expires_at").notNull(), createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => ({ accountIndex: index("attendance_sessions_account_idx").on(table.accountId) }));
export const attendanceRecords = mysqlTable("attendance_records", {
  id: int("id").autoincrement().primaryKey(), accountId: int("account_id").notNull(), attendanceDate: date("attendance_date", { mode: "string" }).notNull(),
  checkInAt: timestamp("check_in_at"), checkInPhoto: mediumtext("check_in_photo"), checkInMime: varchar("check_in_mime", { length: 32 }),
  checkOutAt: timestamp("check_out_at"), checkOutPhoto: mediumtext("check_out_photo"), checkOutMime: varchar("check_out_mime", { length: 32 }),
  workedMinutes: int("worked_minutes"), status: mysqlEnum("status", ["present", "incomplete"]).default("incomplete").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => ({ accountDateUnique: uniqueIndex("attendance_account_date_uq").on(table.accountId, table.attendanceDate), dateIndex: index("attendance_date_idx").on(table.attendanceDate) }));
export const backupSnapshots = mysqlTable("backup_snapshots", {
  id: int("id").autoincrement().primaryKey(), createdAt: timestamp("created_at").defaultNow().notNull(), createdBy: varchar("created_by", { length: 32 }).notNull(), compressedJson: longtext("compressed_json").notNull(), byteLength: bigint("byte_length", { mode: "number" }).notNull(),
});
export type AttendanceAccount = typeof attendanceAccounts.$inferSelect;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
