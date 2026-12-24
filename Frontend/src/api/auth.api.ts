import apiClient from "./axios";
import { oneAtATime } from "../utils/otherTabs";

interface LoginSuccess {
   Status: string;
  Data: {
    status: string;
    isEmailVerified: boolean;
    accessToken?: string;
    id?: string;
    verificationLink?: string;
  };
}
interface SignupSuccess {
  Status: string;
  Data: UserData;
}

interface UserData {
  id: string;
  email: string;
  isEmailVerified: boolean;
  createdAt: Date;

}
const userlogin = async (
  email: string,
  password: string,
): Promise<LoginSuccess> => {
  const userdata = await apiClient.post<LoginSuccess>("auth/login", {
    email: email.trim(),
    password: password.trim(),
  });
  return userdata.data;
};

const userRefresh = async (): Promise<LoginSuccess> => {
  const userdata = await oneAtATime(() =>
    apiClient.post<LoginSuccess>("auth/refresh"),
  );
  return userdata.data;
};

const userSignup = async (
  email: string,
  password: string,
): Promise<SignupSuccess> => {
  const userdata = await apiClient.post<SignupSuccess>("auth/signup", {
    email: email.trim(),
    password: password.trim(),
  });
  return userdata.data;
};

const userVerify = async (token: string, password: string) : Promise<LoginSuccess> => {
  const userdata = await apiClient.post<LoginSuccess>("auth/verify-email", {
    token,
    password: password.trim(),
  });
  return userdata.data;
};

const resendVerification = async (email: string): Promise<void> => {
  await apiClient.post("auth/resend-verification", { email: email.trim() });
};

const forgotPassword = async (email: string): Promise<void> => {
  await apiClient.post("auth/forgot-password", { email: email.trim() });
};

const resetPassword = async (token: string, password: string): Promise<void> => {
  await apiClient.post("auth/reset-password", { token, password });
};

// Signs out the other devices; this one goes on with the new access token.
const changePassword = async (
  currentPassword: string,
  password: string,
): Promise<string> => {
  const response = await apiClient.post<{ Data: { accessToken: string } }>(
    "auth/change-password",
    { currentPassword, password },
  );
  return response.data.Data.accessToken;
};

const userLogout = async():Promise<string>=>{
  const usedata = await oneAtATime(() => apiClient.post<string>("/auth/logout"));
  return usedata.data;
}
const deleteAccount = async (password: string): Promise<void> => {
  await apiClient.delete("/auth/account", { data: { password } });
};
export default {
  userlogin,
  userRefresh,
  userSignup,
  userVerify,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  userLogout,
  deleteAccount,
};
