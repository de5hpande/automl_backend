import { z } from "zod";

// ---------- Reusable fields ----------

// trim + lowercase FIRST, then check it is an email
const emailField = z
  .string("Email is required")
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

const nameField = (label: string) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(50, `${label} must be at most 50 characters`);

// Same rules as validator.isStrongPassword in your JS backend
const strongPassword = z
  .string("Password is required")
  .min(8, "Password must be at least 8 characters")
  .max(100, "Password must be at most 100 characters")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a number")
  .regex(/[^A-Za-z0-9]/, "Password must contain a symbol");

// ---------- One schema per route ----------

export const signupSchema = z.object({
  firstName: nameField("First name"),
  lastName: nameField("Last name"),
  emailId: emailField,
  password: strongPassword,
});

export const loginSchema = z.object({
  emailId: emailField,
  password: z.string("Password is required").min(1, "Password is required"),
});

export const verifyOtpSchema = z.object({
  emailId: emailField,
  otp: z.coerce
    .string() // accepts "482913" or 482913 (number) and turns it into text
    .trim()
    .regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const resendOtpSchema = z.object({
  emailId: emailField,
});

// ---------- TypeScript types made FROM the schemas ----------

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
