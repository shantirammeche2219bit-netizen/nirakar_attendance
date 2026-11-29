import "dotenv/config";
import express from "express";
import { configureAttendanceApp } from "./backend/app.js";

const app = configureAttendanceApp(express());
export default app;
