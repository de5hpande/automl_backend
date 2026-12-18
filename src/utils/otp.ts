import crypto from "crypto";
import bcrypt from "bcrypt";

// 6-digit OTP, e.g. "482913" (crypto is safer than Math.random for security codes)
export const generateOtp = (): string => {
  return crypto.randomInt(100000, 1000000).toString();
};

// We store only the hash, so a database leak does not leak working codes
export const hashOtp = async (otp: string): Promise<string> => {
  return bcrypt.hash(otp, 10);
};

export const compareOtp = async (otp: string, otpHash: string): Promise<boolean> => {
  return bcrypt.compare(otp, otpHash);
};
