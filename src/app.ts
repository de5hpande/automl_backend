import { env, isProduction, corsOrigins } from "./config/env"; // first: loads .env
import express, { type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { connectDB } from "./config/database";

const app = express();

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

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    console.log("Database connected");
    app.listen(env.PORT, () => {
      console.log(
        `Server listening on port ${env.PORT} (${isProduction ? "production" : "development"})`
      );
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Database cannot be connected:", message);
    process.exit(1);
  }
};

startServer();
