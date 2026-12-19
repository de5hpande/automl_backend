import type { Server } from "node:http";
import mongoose from "mongoose";
import { env, isProduction } from "./config/env"; // first: loads .env
import { app } from "./app";
import { connectDB } from "./config/database";

const SHUTDOWN_TIMEOUT_MS = 25_000;

let server: Server | undefined;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    console.log("Database connected");
    server = app.listen(env.PORT, () => {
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

// Ctrl+C, a deploy or `tsx watch` restarting: finish open requests, close MongoDB, then exit
const shutdown = (signal: string): void => {
  console.log(`${signal} received, shutting down...`);

  // Don't wait forever (e.g. a long AI stream is still open)
  setTimeout(() => {
    console.error("Shutdown took too long, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  const closeDatabase = (): void => {
    mongoose
      .disconnect()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };

  if (server) {
    server.close(closeDatabase); // stop accepting new requests, wait for open ones
  } else {
    closeDatabase();
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
