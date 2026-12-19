import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/AppError";
import { isProduction } from "../config/env";

// Runs when no route matched the URL
export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Every error in the app ends up here and is sent in ONE format
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // 0. A response (e.g. an SSE stream) has already started: we can't send JSON now, just close it
  if (res.headersSent) {
    console.error("Error after the response started:", err);
    res.end();
    return;
  }

  // 1. Errors we threw on purpose: new AppError("...", 401)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }

  // 2. A Mongoose schema rule was broken (required, minlength, ...)
  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  // 3. The request body was not valid JSON (thrown by express.json())
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ success: false, message: "Request body is not valid JSON" });
    return;
  }

  // 4. Anything else is a bug: log it, and hide the details from users in production
  console.error("Unexpected error:", err);
  const message = err instanceof Error ? err.message : String(err);
  res.status(500).json({
    success: false,
    message: isProduction ? "Something went wrong" : message,
  });
};
