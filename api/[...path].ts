import "dotenv/config";
import express from "express";
import { configureAttendanceApp } from "../backend/app";

// Vercel routes every /api/* request through this function. Keeping the
// Express app here makes API deployment independent of framework detection.
const app = configureAttendanceApp(express());

export default app;
