import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/AppError";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Builds a limiter: at most `limit` requests per IP address in 15 minutes.
// Too many → 429, sent through our error middleware like every other error.
const createLimiter = (limit: number, message: string) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: "draft-8", // tells the client when it may try again (RateLimit header)
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(message, 429)),
  });

// Password guessing
export const loginLimiter = createLimiter(10, "Too many login attempts. Try again in 15 minutes");

// Each of these can send an email or check an OTP
export const otpLimiter = createLimiter(
  5,
  "Too many requests for verification codes. Try again in 15 minutes"
);
