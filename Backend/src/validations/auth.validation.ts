import { z } from "zod";

const email = z
  .string("Enter your email")
  .trim()
  .toLowerCase()
  .email("Invalid email format");

// The same rules are shown on the page (Frontend/src/utils/password.ts).
const newPassword = z
  .string("Enter a password")
  .min(8, "Use at least 8 characters for your password")
  .max(72, "Use at most 72 characters for your password")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

const givenPassword = z.string("Enter your password").min(1, "Enter your password");
const linkToken = z.string("The link is incomplete").min(1, "The link is incomplete").max(200);

const signupSchema = z.object({ email, password: newPassword });

const loginSchema = z.object({
  email: z.string("Invalid credentials").trim().toLowerCase().email("Invalid credentials"),
  password: z.string("Invalid credentials").min(1, "Invalid credentials"),
});

const emailSchema = z.object({ email });
const verifySchema = z.object({ token: linkToken, password: givenPassword });
const resetSchema = z.object({ token: linkToken, password: newPassword });
const changeSchema = z.object({
  currentPassword: givenPassword,
  password: newPassword,
});
const deleteAccountSchema = z.object({ password: givenPassword });

export default {
  signupSchema,
  loginSchema,
  emailSchema,
  verifySchema,
  resetSchema,
  changeSchema,
  deleteAccountSchema,
};
