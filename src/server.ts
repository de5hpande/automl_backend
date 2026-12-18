import { env, isProduction } from "./config/env"; // first: loads .env
import { app } from "./app";
import { connectDB } from "./config/database";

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
