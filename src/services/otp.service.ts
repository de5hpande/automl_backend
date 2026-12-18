import { Otp } from "../models/otp.model";
import { generateOtp, hashOtp, compareOtp } from "../utils/otp";
import { sendOtpEmail } from "./email.service";
import { AppError } from "../utils/AppError";

const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;

// Creates a new OTP, saves its hash, and emails it
export const createAndSendOtp = async (emailId: string): Promise<void> => {
  // 1. Cooldown: stop people from spamming "resend"
  const existing = await Otp.findOne({ emailId });
  if (existing) {
    const secondsSinceLast = (Date.now() - existing.createdAt.getTime()) / 1000;
    if (secondsSinceLast < RESEND_COOLDOWN_SECONDS) {
      const wait = Math.ceil(RESEND_COOLDOWN_SECONDS - secondsSinceLast);
      throw new AppError(`Please wait ${wait} seconds before requesting a new OTP`, 429);
    }
  }

  // 2. Make a new OTP and replace any old one
  const otp = generateOtp();
  const otpHash = await hashOtp(otp);

  await Otp.deleteMany({ emailId });
  const otpDoc = await Otp.create({
    emailId,
    otpHash,
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
  });

  // 3. Send the email. If it fails, delete the OTP so the user can retry immediately
  try {
    await sendOtpEmail(emailId, otp, OTP_EXPIRY_MINUTES);
  } catch (err) {
    await Otp.deleteOne({ _id: otpDoc._id });
    throw err;
  }
};

// Checks the OTP the user typed. Throws an AppError if it is wrong.
export const verifyOtp = async (emailId: string, otp: string): Promise<void> => {
  const record = await Otp.findOne({ emailId });

  if (!record) {
    throw new AppError("OTP expired or not found. Please request a new one", 400);
  }

  // The TTL index deletes expired docs only about once a minute, so check the time ourselves too
  if (record.expiresAt < new Date()) {
    await Otp.deleteOne({ _id: record._id });
    throw new AppError("OTP expired. Please request a new one", 400);
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await Otp.deleteOne({ _id: record._id });
    throw new AppError("Too many wrong attempts. Please request a new OTP", 429);
  }

  const isValid = await compareOtp(otp, record.otpHash);
  if (!isValid) {
    record.attempts += 1;
    await record.save();
    throw new AppError("Invalid OTP", 400);
  }

  // Correct: delete it so it can't be used again
  await Otp.deleteOne({ _id: record._id });
};
