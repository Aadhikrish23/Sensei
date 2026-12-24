import { Resend } from "resend";
import logger from "../utils/logger/logger.js";
import { AppError } from "../utils/AppError.js";

const resend = new Resend(process.env.RESEND_API_KEY);

const button = (link: string, label: string) => `
        <a href="${link}"
        style="padding:10px 16px;background:#6366f1;color:white;text-decoration:none;border-radius:6px;">
        ${label}
        </a>`;

async function send(to: string, subject: string, html: string) {
  try {
    const response = await resend.emails.send({
      from: "Sensei <verify@sensei-ai.site>",
      to,
      subject,
      html,
    });
    if (!response?.data?.id) {
      throw new Error(response?.error?.message ?? "Email sending failed");
    }
  } catch (error) {
    logger.error({
      event: "EMAIL_FAILED",
      subject,
      message: error instanceof Error ? error.message : String(error),
    });
    throw new AppError(
      "We couldn't send the email. Please try again in a few minutes.",
      502,
      "EMAIL_FAILED",
    );
  }
}

export const sendVerificationEmail = (email: string, link: string) =>
  send(
    email,
    "Verify your Sensei account",
    `
        <h2>Welcome to Sensei</h2>
        <p>Someone, hopefully you, signed up to Sensei with this address. Open the
        link and enter the password you chose to finish.</p>
        ${button(link, "Verify Email")}
        <p>This link expires in 15 minutes. If you did not sign up, ignore this email.</p>
      `,
  );

export const sendPasswordResetEmail = (email: string, link: string) =>
  send(
    email,
    "Choose a new Sensei password",
    `
        <h2>Choose a new password</h2>
        <p>Open the link to choose a new password. It works once, for 30 minutes,
        and signs you out everywhere.</p>
        ${button(link, "Choose a new password")}
        <p>If you did not ask for this, ignore this email. Your password stays the same.</p>
      `,
  );
