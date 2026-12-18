import type { Request, Response, NextFunction, CookieOptions } from "express";
import bcrypt from "bcrypt";
import { User, type IUser, type UserDocument } from "../models/user.model";
import { createAndSendOtp, verifyOtp } from "../services/otp.service";
import { AppError } from "../utils/AppError";
import { isProduction } from "../config/env";
import type {
  SignupInput,
  LoginInput,
  VerifyOtpInput,
  ResendOtpInput,
} from "../validators/auth.validator";

// ---------- Cookie settings ----------

const BASE_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true, // browser JavaScript can't read the cookie (protects against XSS)
  secure: isProduction, // HTTPS only in production (localhost is plain http)
  sameSite: "lax",
  path: "/",
};

const COOKIE_OPTIONS: CookieOptions = {
  ...BASE_COOKIE_OPTIONS,
  maxAge: 24 * 60 * 60 * 1000, // 1 day, same as the JWT's expiresIn
};

// ---------- What we send back about a user (never the password hash) ----------

type SafeUser = Omit<IUser, "password"> & { _id: string };

const toSafeUser = (user: UserDocument): SafeUser => ({
  _id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  emailId: user.emailId,
  isEmailVerified: user.isEmailVerified,
});

// ---------- POST /signup ----------
export const signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { firstName, lastName, emailId, password } = req.body as SignupInput;

    const existingUser = await User.findOne({ emailId });
    if (existingUser?.isEmailVerified) {
      throw new AppError("Email is already registered. Please login", 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    if (existingUser) {
      // Signed up before but never verified: update their details and send a new OTP
      existingUser.firstName = firstName;
      existingUser.lastName = lastName;
      existingUser.password = passwordHash;
      await existingUser.save();
    } else {
      await User.create({ firstName, lastName, emailId, password: passwordHash });
    }

    await createAndSendOtp(emailId);

    res.status(201).json({
      success: true,
      message: "OTP sent to your email. Please verify to complete signup",
    });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /verify-otp ----------
export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { emailId, otp } = req.body as VerifyOtpInput;

    const user = await User.findOne({ emailId });
    if (!user) {
      throw new AppError("User not found. Please sign up first", 404);
    }
    if (user.isEmailVerified) {
      throw new AppError("Email already verified. Please login", 400);
    }

    await verifyOtp(emailId, otp); // throws if wrong or expired

    user.isEmailVerified = true;
    await user.save();

    res.cookie("token", user.getJWT(), COOKIE_OPTIONS);
    res.json({ success: true, message: "Email verified successfully", data: toSafeUser(user) });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /resend-otp ----------
export const resendOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { emailId } = req.body as ResendOtpInput;

    const user = await User.findOne({ emailId });
    if (!user) {
      throw new AppError("User not found. Please sign up first", 404);
    }
    if (user.isEmailVerified) {
      throw new AppError("Email already verified. Please login", 400);
    }

    await createAndSendOtp(emailId);

    res.json({ success: true, message: "A new OTP has been sent to your email" });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /login ----------
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { emailId, password } = req.body as LoginInput;

    const user = await User.findOne({ emailId });
    // Same message for "no user" and "wrong password", so strangers can't find out who is registered
    if (!user || !(await user.validatePassword(password))) {
      throw new AppError("Invalid credentials", 401);
    }

    // Checked AFTER the password, for the same reason
    if (!user.isEmailVerified) {
      throw new AppError("Please verify your email first", 403);
    }

    res.cookie("token", user.getJWT(), COOKIE_OPTIONS);
    res.json({ success: true, message: "Login successful", data: toSafeUser(user) });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /profile (needs userAuth) ----------
export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError("Please login", 401);
    }
    res.json({ success: true, data: toSafeUser(req.user) });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /logout ----------
export const logout = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.clearCookie("token", BASE_COOKIE_OPTIONS); // must match the options it was set with
    res.json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};
