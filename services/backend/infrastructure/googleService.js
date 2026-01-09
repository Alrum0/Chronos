import crypto, { publicDecrypt } from "crypto";
import ApplicationError from "./ApplicationError.js";
import Cipher from "./Cipher.js";
import { date } from "zod";

export class GoogleService {
  constructor() {
    this.userToToken = {};
    this.userToCalendarCache = {};
  }

  async refreshAccessToken(encryptedRefreshToken) {
    const decryptedToken = Cipher.decrypt(encryptedRefreshToken);
    const params = new URLSearchParams();
    params.append("client_id", process.env.GOOGLE_CLIENT_ID);
    params.append("client_secret", process.env.GOOGLE_CLIENT_SECRET);
    params.append("refresh_token", decryptedToken);
    params.append("grant_type", "refresh_token");
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new ApplicationError("Failed to refresh access token");
    }
    return data.access_token;
  }

  async getGoogleCalendars(userId, access_token, refresh_token) {
    if (this.userToCalendarCache[userId]) {
      const cache = this.userToCalendarCache[userId];
      const now = new Date();
      const diff = (now - cache.date) / 1000 / 60; // minutes
      if (diff < 10) {
        return cache.data;
      } else {
        delete this.userToCalendarCache[userId];
      }
    }
    let response = await fetch(
      "https://www.googleapis.com/calendar/v3/users/me/calendarList",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      }
    );

    if (response.status === 401) {
      access_token = await this.refreshAccessToken(refresh_token);
      this.saveUserAccessToken(userId, access_token);
      response = await fetch(
        "https://www.googleapis.com/calendar/v3/users/me/calendarList",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${access_token}`,
          },
        }
      );
    }
    if (response.ok === false) {
      console.error(await response.text());
      throw new ApplicationError("Failed to fetch Google Calendars");
    }
    const calendars = (await response.json()).items;
    this.userToCalendarCache[userId] = {
      userId: userId,
      data: calendars,
      date: new Date(),
    };

    return calendars;
  }

  googleCalendarToOurCalendar(googleCalendar) {
    return {
      _id: googleCalendar.id,
      title:
        googleCalendar.primary === true
          ? "Personal Google Calendar"
          : googleCalendar.summary,
      description: googleCalendar.description || "",
      timeZone: googleCalendar.timeZone || "UTC",
      color: googleCalendar.backgroundColor || "#009de8",
      accessRole: googleCalendar.accessRole,
      source: "google",
    };
  }

  async getGoogleEvents(
    calendarIds,
    userId,
    access_token,
    refresh_token,
    start,
    end
  ) {
    const allEvents = Promise.all(
      calendarIds.map((calendarId) =>
        this.getGoogleEventsFromCalendar(
          calendarId,
          userId,
          access_token,
          refresh_token,
          start,
          end
        )
      )
    );
    return (await allEvents).flat();
  }

  async getGoogleEventsFromCalendar(
    calendarId,
    userId,
    access_token,
    refresh_token,
    start,
    end
  ) {
    let response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        calendarId
      )}/events?` +
        new URLSearchParams({
          timeMin: new Date(start).toISOString(),
          timeMax: new Date(end).toISOString(),
          singleEvents: "true", // expand recurring events
          orderBy: "startTime", // optional sorting
        }),
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      }
    );

    if (response.status === 401) {
      access_token = await this.refreshAccessToken(refresh_token);
      this.saveUserAccessToken(userId, access_token);
      response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
          calendarId
        )}/events?` +
          new URLSearchParams({
            timeMin: new Date(start).toISOString(),
            timeMax: new Date(end).toISOString(),
            singleEvents: "true", // expand recurring events
            orderBy: "startTime", // optional sorting
          }),
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${access_token}`,
          },
        }
      );
    }
    if (response.ok === false) {
      throw new ApplicationError("Failed to fetch Google Calendar events");
    }

    const data = await response.json();
    return data.items;
  }

  saveUserAccessToken(userId, accessToken) {
    this.userToToken[userId] = accessToken;
  }
  getUserAccessToken(userId) {
    return this.userToToken[userId];
  }
}

export let googleServiceInstance = null;

export function getGoogleServiceInstance() {
  if (!googleServiceInstance) {
    googleServiceInstance = new GoogleService();
  }
  return googleServiceInstance;
}
