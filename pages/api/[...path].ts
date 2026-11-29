import type { NextApiRequest, NextApiResponse } from "next";
import { createAttendanceApp } from "../../backend/app";

export const config = { api: { bodyParser: false } };
const app = createAttendanceApp();

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : segments ? [segments] : [];
  const query = req.url?.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
  req.url = `/api/${path.map(segment => encodeURIComponent(segment)).join("/")}${query}`;
  app(req as never, res as never);
}
