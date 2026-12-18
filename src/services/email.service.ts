import { SendEmailCommand } from "@aws-sdk/client-ses";
import { sesClient } from "../config/ses";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

// Everything one email needs
interface EmailContent {
  to: string;
  subject: string;
  html: string; // for email apps that show formatting
  text: string; // plain-text fallback
}

// Sends any email through AWS SES
export const sendEmail = async ({ to, subject, html, text }: EmailContent): Promise<void> => {
  const command = new SendEmailCommand({
    Source: env.SES_FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Charset: "UTF-8", Data: subject },
      Body: {
        Html: { Charset: "UTF-8", Data: html },
        Text: { Charset: "UTF-8", Data: text },
      },
    },
  });

  try {
    await sesClient.send(command);
  } catch (err) {
    // Log the real reason for us, show a simple message to the user
    console.error("SES send failed:", err instanceof Error ? `${err.name}: ${err.message}` : err);
    throw new AppError("Could not send email. Please try again later", 503);
  }
};

// Sends the OTP email specifically
export const sendOtpEmail = async (
  to: string,
  otp: string,
  expiryMinutes: number
): Promise<void> => {
  const html = `
    <div style="font-family: Arial, sans-serif;">
      <h2>Verify your email</h2>
      <p>Your verification code is:</p>
      <h1 style="letter-spacing: 4px;">${otp}</h1>
      <p>This code expires in ${expiryMinutes} minutes. If you did not sign up, ignore this email.</p>
    </div>
  `;
  const text = `Your verification code is ${otp}. It expires in ${expiryMinutes} minutes.`;

  await sendEmail({ to, subject: "Your verification code", html, text });
};
