import "dotenv/config";
import express from "express";
import { configureAttendanceApp } from "./backend/app";

const app = configureAttendanceApp(express());
export default app;
