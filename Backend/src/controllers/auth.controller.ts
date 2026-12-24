import { Request, Response } from "express";
import authServices from "../services/auth.services.js";
import authValidation from "../validations/auth.validation.js";
import { refreshLifetimeMs } from "../services/session.service.js";
import accountService from "../services/account.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";

const cookieBase = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
};

const setRefreshCookie = (res: Response, token: string) =>
  res.cookie("refreshToken", token, { ...cookieBase, maxAge: refreshLifetimeMs() });

const clearRefreshCookie = (res: Response) =>
  res.clearCookie("refreshToken", cookieBase);

// Signs this device in with the session just made.
const signIn = (
  res: Response,
  session: { userid: string; accessToken: string; refreshToken: string },
) => {
  setRefreshCookie(res, session.refreshToken);
  return res.status(200).json({
    status: "SUCCESS",
    Data: { id: session.userid, accessToken: session.accessToken },
  });
};

const signup = asyncHandler(async (req: Request, res: Response) => {
  const validatedData = authValidation.signupSchema.parse(req.body);

  const userdata = await authServices.createUser(
    validatedData.email,
    validatedData.password
  );

  return res.status(201).json({
    Status: "SUCCESS",
    Data: userdata,
  });
});

const login = asyncHandler(async (req: Request, res: Response) => {
  const validatedData = authValidation.loginSchema.parse(req.body);

  const userdata = await authServices.loginuser(
    validatedData.email,
    validatedData.password
  );

  if (userdata.status === "Not Verified") {
    return res.status(200).json({
      Status: "Not Verified",
      Data: userdata,
    });
  }

  if (userdata.status === "Verified") {
    setRefreshCookie(res, userdata.refreshToken);

    return res.status(200).json({
      status: "SUCCESS",
      Data: {
        id: userdata.id,
        accessToken: userdata.accessToken,
        isEmailVerified: userdata.isEmailVerified,
      },
    });
  }

  throw new AppError("Login failed", 400);
});

const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    throw new AppError("Session expired login again...", 401);
  }

  return signIn(res, await authServices.refresh(token));
});

const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = authValidation.verifySchema.parse(req.body);
  return signIn(res, await authServices.verifyEmail(token, password));
});

const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = authValidation.emailSchema.parse(req.body);
  await authServices.resendVerification(email);
  return res.status(200).json({ status: "SUCCESS", Data: null });
});

const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = authValidation.emailSchema.parse(req.body);
  await authServices.forgotPassword(email);
  return res.status(200).json({ status: "SUCCESS", Data: null });
});

const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = authValidation.resetSchema.parse(req.body);
  await authServices.resetPassword(token, password);
  clearRefreshCookie(res);
  return res.status(200).json({ status: "SUCCESS", Data: null });
});

const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, password } = authValidation.changeSchema.parse(req.body);
  return signIn(
    res,
    await authServices.changePassword(req.user!.id, currentPassword, password),
  );
});

const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const { password } = authValidation.deleteAccountSchema.parse(req.body ?? {});

  await accountService.deleteAccount(req.user!.id, password);

  clearRefreshCookie(res);

  return res.status(200).json({ Status: "SUCCESS", Data: "Account deleted" });
});

const logout = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies.refreshToken;

  if (token) {
    await authServices.logout(token);
  }

  clearRefreshCookie(res);

  return res.status(200).json({
    Status: "SUCCESS",
    Data: "User logged out",
  });
});

export default {
  signup,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  refresh,
  logout,
  deleteAccount,
};