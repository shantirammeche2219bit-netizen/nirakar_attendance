import type { Express } from "express";
import express from "express";
import { registerAttendanceApi } from "./api";

export function configureAttendanceApp(app: Express): Express {
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16mb" }));
  app.use(express.urlencoded({ limit: "3mb", extended: false }));
  app.use("/api", (req, res, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && req.get("sec-fetch-site") === "cross-site") {
      return res.status(403).json({ error: "Cross-site requests are not permitted." });
    }
    next();
  });
  app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "nirakar-attendance" }));
  app.get("/api/platform/config.js", (_req, res) => res.type("application/javascript").send("window.__NIRAKAR_CONFIG__ = {};"));
  registerAttendanceApi(app);
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof Error) {
      console.error("[Attendance API]", error.stack || error.message);
    } else if (error && typeof error === "object") {
      const dbError = error as Record<string, unknown>;
      console.error("[Attendance API]", JSON.stringify({
        name: dbError.name,
        code: dbError.code,
        message: dbError.message,
        details: dbError.details,
        hint: dbError.hint,
      }));
    } else {
      console.error("[Attendance API]", String(error));
    }
    if (!res.headersSent) {
      const message = error instanceof Error ? error.message : "";
      if (message.startsWith("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")) {
        res.status(503).json({ error: "Server setup is incomplete: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the server environment, then redeploy." });
        return;
      }
      if (message.startsWith("Set SUPABASE_URL and SUPABASE_ANON_KEY")) {
        res.status(503).json({ error: "Server setup is incomplete: add SUPABASE_URL and SUPABASE_ANON_KEY to the server environment, then redeploy." });
        return;
      }
      res.status(500).json({ error: "The request could not be completed. Please try again." });
    }
  });
  return app;
}

export function createAttendanceApp(): Express {
  return configureAttendanceApp(express());
}
