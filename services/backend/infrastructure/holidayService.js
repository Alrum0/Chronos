import Calendar from "../models/Calendar.js";
import Event from "../models/Event.js";
import CalendarUser from "../models/CalendarUser.js";
import EventCalendar from "../models/EventCalendar.js";
import mongoose from "mongoose";

const SYSTEM_USER_ID = new mongoose.Types.ObjectId("000000000000000000000000");

const countryNames = {
  AD: "Andorra",
  AL: "Albania",
  AR: "Argentina",
  AT: "Austria",
  AU: "Australia",
  BA: "Bosnia and Herzegovina",
  BE: "Belgium",
  BG: "Bulgaria",
  BR: "Brazil",
  CA: "Canada",
  CH: "Switzerland",
  CL: "Chile",
  CN: "China",
  CO: "Colombia",
  CZ: "Czechia",
  DE: "Germany",
  DK: "Denmark",
  EE: "Estonia",
  ES: "Spain",
  FI: "Finland",
  FR: "France",
  GB: "United Kingdom",
  GR: "Greece",
  HR: "Croatia",
  HU: "Hungary",
  IE: "Ireland",
  IT: "Italy",
  JP: "Japan",
  KR: "South Korea",
  LT: "Lithuania",
  LV: "Latvia",
  MX: "Mexico",
  NL: "Netherlands",
  NO: "Norway",
  NZ: "New Zealand",
  PL: "Poland",
  PT: "Portugal",
  RO: "Romania",
  RS: "Serbia",
  RU: "Russia",
  SE: "Sweden",
  SI: "Slovenia",
  SK: "Slovakia",
  TR: "Turkey",
  UA: "Ukraine",
  US: "United States",
  ZA: "South Africa",
};

async function fetchHolidaysByCountry(countryCode, year) {
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch holidays: ${response.status} ${response.statusText}`
    );
  }
  return await response.json();
}

async function getOrCreateHolidayCalendar(countryCode) {
  let calendar = await Calendar.findOne({
    systemCalendar: true,
    countryCode: countryCode,
  });

  if (calendar) return calendar;

  const countryName = countryNames[countryCode] || countryCode;
  calendar = new Calendar({
    title: `${countryName} Holidays`,
    description: `National holidays for ${countryName}`,
    color: "#f28b82",
    authorId: SYSTEM_USER_ID,
    public: "public",
    systemCalendar: true,
    countryCode: countryCode,
  });
  await calendar.save();

  const currentYear = new Date().getFullYear();
  await populateHolidayEvents(calendar._id, countryCode, currentYear);
  await populateHolidayEvents(calendar._id, countryCode, currentYear + 1);

  return calendar;
}

async function populateHolidayEvents(calendarId, countryCode, year) {
  try {
    const holidays = await fetchHolidaysByCountry(countryCode, year);
    for (const holiday of holidays) {
      const startDate = new Date(holiday.date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(holiday.date);
      endDate.setHours(23, 59, 59, 999);

      const event = await Event.findOneAndUpdate(
        { calendarId, title: holiday.localName || holiday.name, startDate },
        {
          title: holiday.localName || holiday.name,
          description: holiday.name,
          startDate,
          endDate,
          fullDay: true,
          authorId: SYSTEM_USER_ID,
          calendarId,
          type: "event",
          systemEvent: true,
        },
        { upsert: true, new: true }
      );

      await EventCalendar.findOneAndUpdate(
        { eventId: event._id, calendarId },
        { eventId: event._id, calendarId, role: "organizer" },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error(`Failed to populate holidays for ${countryCode}:`, err);
  }
}

async function subscribeUserToHolidayCalendar(userId, countryCode) {
  const calendar = await getOrCreateHolidayCalendar(countryCode);
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const existing = await CalendarUser.findOne({
    userId: userObjectId,
    calendarId: calendar._id,
  });
  if (!existing) {
    const calendarUser = new CalendarUser({
      userId: userObjectId,
      calendarId: calendar._id,
      role: "viewer",
    });
    await calendarUser.save();
  }
  return calendar;
}

async function getAllHolidayCalendars() {
  return await Calendar.find({ systemCalendar: true });
}

export default {
  fetchHolidaysByCountry,
  getOrCreateHolidayCalendar,
  subscribeUserToHolidayCalendar,
  getAllHolidayCalendars,
  countryNames,
};
