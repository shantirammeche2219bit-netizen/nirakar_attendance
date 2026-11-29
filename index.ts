import "dotenv/config";
import express from "express";
import { configureAttendanceApp } from "./backend/app.js";

const app = configureAttendanceApp(express());

// Vercel routes the root Express function before its SPA rewrite, so serve the
// copied Vite build here as well as from the standalone production server.
app.use(express.static("public"));
app.get("*", (req, res, next) => {
  if (req.path === "/api" || req.path.startsWith("/api/")) return next();
  res.sendFile("index.html", { root: "public" }, error => {
    if (error) next(error);
  });
});

export default app;
