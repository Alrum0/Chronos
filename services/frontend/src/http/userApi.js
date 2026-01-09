import { $authHost } from "./index";

export const updateUser = async (data) => {
  return await $authHost.put(`/user/me`, data);
};

export const getUserById = async (id) => {
  return await $authHost.get(`/user/${id}`);
};

export const toggleGoogleSync = async () => {
  return await $authHost.post("/user/google-sync/toggle");
};

export const setGoogleSync = async (enabled) => {
  return await $authHost.post("/user/google-sync", { enabled });
};

export const getGoogleSyncStatus = async () => {
  return await $authHost.get("/user/google-sync");
};

export const searchEventParticipants = async (query, calendarId) => {
  const params = { query };
  if (calendarId) {
    params.calendarId = calendarId;
  }
  return await $authHost.get("/user/search/participants", { params });
};
