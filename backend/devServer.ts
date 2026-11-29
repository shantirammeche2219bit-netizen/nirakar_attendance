import type { Express } from "express";
import type { Server } from "node:http";
import express from "express";
import { createServer as createViteServer } from "vite";

export async function setupVite(app: Express, _server: Server) {
  const vite = await createViteServer({
    configFile: "vite.config.ts",
    server: { middlewareMode: true },
    appType: "custom",
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    try {
      const { readFile } = await import("node:fs/promises");
      const template = await readFile("frontend/index.html", "utf8");
      res.status(200).type("html").send(await vite.transformIndexHtml(req.originalUrl, template));
    } catch (error) {
      next(error);
    }
  });
}

export function serveStatic(app: Express) {
  app.use(express.static("dist/public"));
  app.get("*", (_req, res) => res.sendFile("index.html", { root: "dist/public" }));
}
