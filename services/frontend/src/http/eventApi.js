import { $authHost } from "./index";

export const getEvents = async (
  calendarIds,
  startDate,
  endDate,
  integrated = false
) => {
  const params = new URLSearchParams();
  calendarIds.forEach((id) => params.append("calendarIds", id));
  params.append("startDate", startDate.toISOString());
  params.append("endDate", endDate.toISOString());
  if (integrated) {
    params.append("integrated", "true");
  }
  return (await $authHost.get(`/event/?${params.toString()}`)).data;
};

export const createEvent = async (data) => {
  return await $authHost.post("/event", data);
};
export const getInvitedEvent = async (id) => {
  return await $authHost.get(`/event/invite/${encodeURIComponent(id)}`);
};
export const acceptEventInvitation = async (id, calendarId) => {
  return await $authHost.post(
    `/event/invite/accept/${encodeURIComponent(id)}`,
    { calendarId }
  );
};

export const deleteEvent = async (id) => {
  return await $authHost.delete(`/event/${id}`);
};

export const updateEvent = async (id, updates) => {
  return await $authHost.put(`/event/${id}`, updates);
};

export const getEventById = async (id) => {
  return await $authHost.get(`/event/${id}`);
};

export const setEventAttendance = async (id, status, occurrenceDate = null) => {
  return await $authHost.post(`/event/${id}/attendance`, {
    status,
    occurrenceDate,
  });
};

export const leaveEvent = async (id) => {
  return await $authHost.post(`/event/${id}/leave`);
};

export const getUserVisibleEvents = async (userId, startDate, endDate) => {
  const params = new URLSearchParams();
  params.append("startDate", startDate.toISOString());
  params.append("endDate", endDate.toISOString());
  return await $authHost.get(`/event/user/${userId}?${params.toString()}`);
};
