import type { Request, Response, NextFunction, RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../utils/AppError";

// Takes a zod schema and gives back a middleware that checks req.body with it
export const validateBody = (schema: z.ZodType): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const result = schema.safeParse(req.body ?? {}); // no body at all → treat as {}

      if (!result.success) {
        const firstMessage = result.error.issues[0]?.message ?? "Invalid request data";
        throw new AppError(firstMessage, 400);
      }

      req.body = result.data; // replace with the CLEANED data (trimmed, lowercased, extra fields removed)
      next();
    } catch (err) {
      next(err);
    }
  };
};
