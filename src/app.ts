import { corsOrigins } from "./config/env"; // first: loads .env
import express, { type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { authRouter } from "./routes/auth.routes";
import { projectRouter } from "./routes/project.routes";
import { notFound, errorHandler } from "./middlewares/error";

// This file only BUILDS the app. server.ts starts it.
export const app = express();

app.set("trust proxy", 1);

// Health check: ok only while MongoDB is connected
app.get("/health", (_req: Request, res: Response) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({ status: dbConnected ? "ok" : "db_disconnected" });
});

if (corsOrigins.length > 0) {
  app.use(cors({ origin: corsOrigins, credentials: true }));
}

app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/auth", authRouter);
app.use("/api/projects", projectRouter);

// Error handling: always last
app.use(notFound);
app.use(errorHandler);
