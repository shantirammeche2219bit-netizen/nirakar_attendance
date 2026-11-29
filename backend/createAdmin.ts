import "dotenv/config";
import { emitKeypressEvents } from "node:readline";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { eq } from "drizzle-orm";
import { attendanceAccounts } from "./drizzle/schema";
import { getDb } from "./db";
import { hashPassword, normalizeMobile } from "./auth";

const rl = createInterface({ input, output });
function hiddenQuestion(label: string): Promise<string> {
  if (!input.isTTY || typeof input.setRawMode !== "function") return Promise.reject(new Error("Run this command in an interactive terminal so passwords are not echoed."));
  return new Promise((resolve, reject) => {
    output.write(label); rl.pause(); emitKeypressEvents(input); input.setRawMode(true); input.resume();
    let value = "";
    const finish = (error?: Error) => { input.off("keypress", onKey); input.setRawMode(false); output.write("\n"); rl.resume(); error ? reject(error) : resolve(value); };
    const onKey = (text: string, key: { name?: string; ctrl?: boolean }) => {
      if (key.ctrl && key.name === "c") return finish(new Error("Cancelled."));
      if (key.name === "return" || key.name === "enter") return finish();
      if (key.name === "backspace") { value = value.slice(0, -1); output.write("\b \b"); return; }
      if (text && !key.ctrl && value.length < 128) { value += text; output.write("•"); }
    };
    input.on("keypress", onKey);
  });
}
try {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL is unavailable. Run this command in the configured server environment.");
  const existing = await db.select({ id: attendanceAccounts.id }).from(attendanceAccounts).where(eq(attendanceAccounts.role, "admin")).limit(1);
  if (existing.length) throw new Error("An administrator already exists. Use the Admin interface to manage accounts.");
  const name = (await rl.question("Administrator name: ")).trim();
  const mobile = normalizeMobile(await rl.question("Registered mobile (+country code recommended): "));
  const password = await hiddenQuestion("Initial password (10–128 characters): ");
  const confirm = await hiddenQuestion("Confirm password: ");
  if (!name || !/^\+?[0-9]{7,16}$/.test(mobile) || password !== confirm) throw new Error("Name, valid mobile, and matching passwords are required.");
  const passwordHash = await hashPassword(password);
  await db.insert(attendanceAccounts).values({ name, mobile, role: "admin", passwordHash, designation: "Administrator" });
  console.log(`Administrator ${name} (${mobile}) created. Sign in through the Admin login.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally { rl.close(); }
