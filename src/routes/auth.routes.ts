import { Router } from "express";
import { validateBody } from "../middlewares/validate";
import { userAuth } from "../middlewares/auth";
import { loginLimiter, otpLimiter } from "../middlewares/rateLimit";
import {
  signupSchema,
  loginSchema,
  verifyOtpSchema,
  resendOtpSchema,
} from "../validators/auth.validator";
import {
  signup,
  verifyEmail,
  resendOtp,
  login,
  getProfile,
  logout,
} from "../controllers/auth.controller";

export const authRouter = Router();

// URL, then middlewares that run first, then the controller
authRouter.post("/signup", otpLimiter, validateBody(signupSchema), signup);
authRouter.post("/verify-otp", otpLimiter, validateBody(verifyOtpSchema), verifyEmail);
authRouter.post("/resend-otp", otpLimiter, validateBody(resendOtpSchema), resendOtp);
authRouter.post("/login", loginLimiter, validateBody(loginSchema), login);
authRouter.get("/profile", userAuth, getProfile);
authRouter.post("/logout", logout);
