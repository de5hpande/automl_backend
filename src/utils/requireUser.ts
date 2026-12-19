import type { Request } from "express";
import type { UserDocument } from "../models/user.model";
import { AppError } from "./AppError";

// For routes behind userAuth: returns req.user, or throws 401 if it is missing.
// After this call TypeScript knows the user exists, so no "possibly undefined" checks.
export const requireUser = (req: Request): UserDocument => {
  if (!req.user) {
    throw new AppError("Please login", 401);
  }
  return req.user;
};
