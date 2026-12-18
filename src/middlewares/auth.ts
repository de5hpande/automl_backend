import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User } from "../models/user.model";
import { AppError } from "../utils/AppError";

// What we put inside the token in user.getJWT()
interface TokenPayload {
  _id: string;
}

// Protects a route: only logged-in users get through, and req.user is set for them
export const userAuth = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    // 1. Read the token from the cookie
    const token: unknown = req.cookies?.token;
    if (typeof token !== "string" || token === "") {
      throw new AppError("Please login", 401);
    }

    // 2. Check the token is real and not expired
    let payload: TokenPayload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    } catch {
      throw new AppError("Session expired or invalid. Please login again", 401);
    }

    // 3. Load the user (they may have been deleted after the token was made)
    const user = await User.findById(payload._id);
    if (!user) {
      throw new AppError("User not found. Please login again", 401);
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
