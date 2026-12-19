import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.coerce.number().default(7777),
  MONGODB_URI: z.string().trim().min(1),
  JWT_SECRET: z.string().trim().min(1),
  AWS_REGION: z.string().trim().min(1),
  SES_FROM_EMAIL: z.string().trim().min(1),
  CORS_ORIGINS: z.string().default(""),
  AI_BACKEND_URL: z
    .string()
    .trim()
    .pipe(z.url())
    .transform((url) => url.replace(/\/+$/, "")), // no trailing slash: URL + "/sessions" never becomes "//sessions"
  AI_BACKEND_API_KEY: z.string().trim().min(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid or missing settings in .env:");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction: boolean = env.NODE_ENV === "production";

export const corsOrigins: string[] = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
