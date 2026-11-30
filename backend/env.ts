import { resolve } from "node:path";
import { config } from "dotenv";

// Next.js loads root .env.local/.env files automatically. Also load the
// backend-specific file used by this project for local development, without
// overriding variables already supplied by Next.js or the hosting platform.
config({ path: resolve(process.cwd(), "backend/.env"), override: false });
