import { Router } from "express";
import { validateBody } from "../middlewares/validate";
import { userAuth } from "../middlewares/auth";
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
authRouter.post("/signup", validateBody(signupSchema), signup);
authRouter.post("/verify-otp", validateBody(verifyOtpSchema), verifyEmail);
authRouter.post("/resend-otp", validateBody(resendOtpSchema), resendOtp);
authRouter.post("/login", validateBody(loginSchema), login);
authRouter.get("/profile", userAuth, getProfile);
authRouter.post("/logout", logout);
