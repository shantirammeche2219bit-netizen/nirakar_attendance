import type { Express } from "express";
import express from "express";
import { registerAttendanceApi } from "./api.js";

export function configureAttendanceApp(app: Express): Express {
  app.disable("x-powered-by");
  app.use(express.json({ limit: "3mb" }));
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
    console.error("[Attendance API]", error instanceof Error ? error.message : "Unknown error");
    if (!res.headersSent) res.status(500).json({ error: "The request could not be completed. Please try again." });
  });
  return app;
}

export function createAttendanceApp(): Express {
  return configureAttendanceApp(express());
}
