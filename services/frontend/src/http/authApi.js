import { $host, $authHost } from "./index";

export const registration = async (
  login,
  fullName,
  email,
  password,
  confirmPassword,
  country,
  timezone
) => {
  const payload = {
    login,
    fullName,
    email,
    password,
    confirmPassword,
    country: country || null,
    timezone: timezone || null,
  };

  return await $host.post("/user/register", payload);
};

export const login = async (login, password) => {
  return await $authHost.post(
    "/user/login",
    { login, password },
    { withCredentials: true }
  );
};

export const logout = async () => {
  return await $authHost.post("/user/logout", {}, {});
};

export const confirmEmail = async (userId, token) => {
  return await $host.get("/user/confirm", {
    params: { userId, token },
  });
};

export const oathLogin = async (code, timezone) => {
  return await $host.get("/user/oauth/google", {
    params: { code, timezone },
    withCredentials: true,
  });
};

export const requestPasswordReset = async (email) => {
  return await $host.post("/user/reset-password", { email });
};

export const resetPassword = async (token, newPassword) => {
  return await $host.post("/user/reset-password/confirm", {
    token,
    newPassword,
  });
};
