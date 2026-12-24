import express from "express";
import rateLimit from "express-rate-limit";
import authenticate from "../middlewares/auth.middleware.js";
import authController from "../controllers/auth.controller.js";

const authRouter = express.Router()

authRouter.post("/signup",authController.signup);
authRouter.post("/verify-email", authController.verifyEmail);
authRouter.post("/resend-verification", authController.resendVerification);
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.post("/reset-password", authController.resetPassword);
authRouter.post("/login",authController.login);
authRouter.post("/refresh",authController.refresh);
authRouter.post("/logout",authController.logout);

// A stolen access token must not allow many password guesses here.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user!.id,
  skip: () => process.env.NODE_ENV === "test",
  message: { status: "FAIL", message: "Too many attempts. Try again later." },
});

authRouter.post(
  "/change-password",
  authenticate,
  passwordLimiter,
  authController.changePassword,
);

authRouter.delete(
  "/account",
  authenticate,
  passwordLimiter,
  authController.deleteAccount,
);

export default authRouter;