import { Schema, model } from "mongoose";

export interface IOtp {
  emailId: string;
  otpHash: string; // we store the HASH, never the real OTP
  attempts: number; // counts wrong guesses
  expiresAt: Date;
  createdAt: Date; // added by { timestamps: true }; used for the resend cooldown
}

const otpSchema = new Schema<IOtp>(
  {
    emailId: { type: String, required: true, lowercase: true, trim: true, index: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL index: MongoDB deletes the document automatically once expiresAt has passed
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = model<IOtp>("Otp", otpSchema);
