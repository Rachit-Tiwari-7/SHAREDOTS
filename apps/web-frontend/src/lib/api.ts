import API from "./axios-client";

type forgotPasswordType = { email: string };
type resetPasswordType = { password: string; verificationCode: string };

type LoginType = {
  email: string;
  password: string;
};

type registerType = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type verifyEmailType = { code: string };
type verifyMFAType = { code: string; secretKey: string };
type mfaLoginType = { code: string; challengeToken: string };

type SessionType = {
  _id: string;
  userId: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

type SessionResponseType = {
  message: string;
  sessions: SessionType[];
};

export type mfaType = {
  message: string;
  secret: string;
  qrImageUrl: string;
};

export const loginMutationFn = async (data: LoginType) =>
  await API.post("/auth/login", data);

export const registerMutationFn = async (data: registerType) =>
  await API.post(`/auth/register`, data);

export const verifyEmailMutationFn = async (data: verifyEmailType) =>
  await API.post(`/auth/verify/email`, data);

export const resendVerificationMutationFn = async (data: { email: string }) =>
  await API.post(`/auth/verify/resend`, data);

export const forgotPasswordMutationFn = async (data: forgotPasswordType) =>
  await API.post(`/auth/password/forgot`, data);

export const resetPasswordMutationFn = async (data: resetPasswordType) =>
  await API.post(`/auth/password/reset`, data);

export const verifyMFALoginMutationFn = async (data: mfaLoginType) =>
  await API.post(`/mfa/verify-login`, data);

export const logoutMutationFn = async () => await API.post(`/auth/logout`);

export const mfaSetupQueryFn = async () => {
  const response = await API.get<mfaType>(`/mfa/setup`);
  return response.data;
};

export const verifyMFAMutationFn = async (data: verifyMFAType) =>
  await API.post(`/mfa/verify`, data);

export const regenerateBackupCodesMutationFn = async () =>
  await API.post<{ message: string; backupCodes: string[] }>(`/mfa/backup-codes/regenerate`);

export const revokeMFAMutationFn = async () => await API.put(`/mfa/revoke`, {});

export const getUserSessionQueryFn = async () => await API.get(`/session`);

export const sessionsQueryFn = async () => {
  const response = await API.get<SessionResponseType>(`/session/all`);
  return response.data;
};

export const sessionDelMutationFn = async (id: string) =>
  await API.delete(`/session/${id}`);

export type NewsletterSubscribeResponse = {
  message: string;
  email: string;
  alreadySubscribed?: boolean;
  emailSent?: boolean;
  emailId?: string;
  emailNote?: string;
};

export const subscribeNewsletterMutationFn = async (data: { email: string; source?: string }) => {
  const response = await API.post<NewsletterSubscribeResponse>(`/newsletter/subscribe`, data);
  return response.data;
};

export const userRoomsQueryFn = async () => {
  const response = await API.get<{
    rooms: Array<{ roomId: string; name: string; coordinatorUrl: string; token?: string; updatedAt?: string }>;
  }>(`/rooms`);
  return response.data;
};

export const saveUserRoomMutationFn = async (data: {
  roomId: string;
  name?: string;
  coordinatorUrl?: string;
  token?: string;
}) => await API.post(`/rooms`, data);

export const deleteUserRoomMutationFn = async (roomId: string) =>
  await API.delete(`/rooms/${encodeURIComponent(roomId)}`);
