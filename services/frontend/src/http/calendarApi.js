import { $authHost } from "./index";

export const getCalendars = async (params) => {
  if (params?.integrated) {
    return await $authHost.get("/calendar/integrated");
  }
  return await $authHost.get("/calendar");
};

export const getCalendarById = async (id) => {
  return await $authHost.get(`/calendar/${encodeURIComponent(id)}`);
};

export const createCalendar = async (
  title,
  description,
  workspace = false,
  isPublic = false
) => {
  return await $authHost.post("/calendar", {
    title,
    description,
    workspace,
    public: isPublic ? "public" : "private",
  });
};

export const updateCalendar = async (id, updates, source) => {
  const data = { ...updates };
  if (source) {
    data.source = source;
  }
  return await $authHost.put(`/calendar/${encodeURIComponent(id)}`, data);
};

export const deleteCalendar = async (id) => {
  return await $authHost.delete(`/calendar/${encodeURIComponent(id)}`);
};

export const acceptCalendarInvitation = async (id) => {
  return await $authHost.post(
    `/calendar/invite/accept/${encodeURIComponent(id)}`
  );
};

export const getInvitedCalendar = async (id) => {
  return await $authHost.get(`/calendar/invite/${encodeURIComponent(id)}`);
};

export const removeUserFromCalendar = async (calendarId, userId) => {
  return await $authHost.delete(
    `/calendar/${encodeURIComponent(calendarId)}/user/${encodeURIComponent(
      userId
    )}`
  );
};

export const removeWorkspaceMember = async (calendarId, userId) => {
  return await $authHost.delete(
    `/calendar/${encodeURIComponent(
      calendarId
    )}/workspace-member/${encodeURIComponent(userId)}`
  );
};

export const leaveCalendar = async (calendarId) => {
  return await $authHost.post(
    `/calendar/${encodeURIComponent(calendarId)}/leave`
  );
};

export const getHolidayCalendars = async () => {
  return await $authHost.get("/calendar/holidays");
};

export const subscribeToHolidayCalendar = async (countryCode) => {
  return await $authHost.post("/calendar/holidays/subscribe", { countryCode });
};
