import type { UserDocument } from "../models/user.model";

// Add "user" to Express's Request type, so TypeScript knows req.user exists
declare global {
  namespace Express {
    interface Request {
      user?: UserDocument; // "?" = optional: only set after userAuth runs
    }
  }
}

export {};
