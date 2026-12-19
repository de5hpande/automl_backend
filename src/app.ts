import { corsOrigins } from "./config/env"; // first: loads .env
import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { authRouter } from "./routes/auth.routes";
import { projectRouter } from "./routes/project.routes";
import { notFound, errorHandler } from "./middlewares/error";
import { isAiServerUp } from "./services/ai.service";

// This file only BUILDS the app. server.ts starts it.
export const app = express();

app.set("trust proxy", 1);
app.use(helmet()); // standard security headers on every response

// Health check: 200 only while MongoDB is connected; also reports the AI server
app.get("/health", async (_req: Request, res: Response) => {
  const dbConnected = mongoose.connection.readyState === 1;
  const aiUp = await isAiServerUp();
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "db_disconnected",
    ai: aiUp ? "ok" : "down",
  });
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
