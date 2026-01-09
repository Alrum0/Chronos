import Event from "../models/Event.js";
import User from "../models/User.js";
import EventCalendar from "../models/EventCalendar.js";
import EventAttendance from "../models/EventAttendance.js";
import CalendarUser from "../models/CalendarUser.js";
import ApplicationError from "./ApplicationError.js";
import Calendar from "../models/Calendar.js";
import Cipher from "./Cipher.js";
import { object } from "zod";

export default class EventService {
  constructor(googleService) {
    this.googleService = googleService;
  }
  async createEvent(eventData) {
    let event = await Event.create(eventData);
    if (event.recurring && event.recurring.pattern != "none") {
      event.recurring.startDate = event.recurring.startDate || event.startDate;
      event.recurring.endDate = event.recurring.endDate || null;
    }

    event.save();

    await this.addCalendarToEvent({
      eventId: event._id,
      calendarId: eventData.calendarId,
      role: "organizer",
    });

    const participants = eventData.participants || [];
    for (const participant of participants) {
      if (participant.calendarId) {
        await this.addCalendarToEvent({
          eventId: event._id,
          calendarId: participant.calendarId,
          role: participant.role || "attendee",
        });
      }
    }

    event = await Event.findById(event._id).lean();
    event.inviteLink = `${process.env.ORIGIN}/event/${Cipher.encrypt(
      event._id.toString()
    )}/invite`;
    return event;
  }
  async getEvent(eventId, occurrenceDate = null) {
    const event = await Event.findById(eventId).lean();
    if (!event) throw new ApplicationError("Event not found or access denied");
    const eventCalendars = await EventCalendar.find({ eventId });
    const calendarIds = eventCalendars.map((ec) => ec.calendarId);
    const calendarUsers = await CalendarUser.find({
      calendarId: { $in: calendarIds },
    }).populate("userId");

    const normalizedOcc = occurrenceDate
      ? new Date(new Date(occurrenceDate).toISOString().split("T")[0])
      : null;
    const attendanceQuery = { eventId };
    if (normalizedOcc) {
      attendanceQuery.occurrenceDate = normalizedOcc;
    } else {
      attendanceQuery.occurrenceDate = null;
    }
    const attendance = await EventAttendance.find(attendanceQuery).lean();

    event.users = calendarIds.map((c) => {
      const user = calendarUsers
        .find((cu) => cu.calendarId.toString() === c.toString())
        ?.userId?.toObject();
      const att = attendance.find(
        (a) => a.userId.toString() === user?._id?.toString()
      );
      return {
        calendarId: c,
        ...user,
        role: eventCalendars.find(
          (ec) => ec.calendarId.toString() === c.toString()
        )?.role,
        attend: att?.status || null,
      };
    });
    event.inviteLink = `${process.env.ORIGIN}/event/${Cipher.encrypt(
      event._id.toString()
    )}/invite`;
    return event;
  }
  async updateEvent(userId, eventId, updateData) {
    updateData = { ...updateData };

    let event = await Event.findById(eventId);

    if (event && event.systemEvent) {
      throw new ApplicationError("System events cannot be modified", 403);
    }

    const calendarIds = updateData.calendarIds;
    if (calendarIds) {
      delete updateData.calendarIds;
    }
    const calendarId = updateData.calendarId;
    if (calendarId) {
      delete updateData.calendarId;
    }
    if (!calendarId && Object.keys(updateData).length == 0) {
      throw new ApplicationError("Insufficient permissions to change event");
    }
    event = await Event.findByIdAndUpdate(eventId, updateData, {
      new: true,
    });
    if (!event) throw new ApplicationError("Event not found or access denied");

    const existingEventCalendars = await this.getEventCalendars(event._id);
    const existingCalendarIds = existingEventCalendars.map((ec) =>
      ec.calendarId.toString()
    );
    if (calendarIds && calendarIds.length > 0) {
      const addOps = [];
      const updateOps = [];
      
      for (const participant of calendarIds) {
        if (!existingCalendarIds.includes(participant.calendarId.toString())) {
          addOps.push(this.addCalendarToEvent({
            eventId: event._id,
            ...participant,
          }));
        }
        if (existingCalendarIds.includes(participant.calendarId.toString())) {
          updateOps.push(this.updateEventCalendarRole(
            event._id,
            participant.calendarId,
            participant.role
          ));
        }
      }
      const usersToDelete = existingEventCalendars.filter(
        (ec) =>
          !calendarIds.find(
            (c) => c.calendarId.toString() === ec.calendarId.toString()
          )
      );

      const deleteOps = usersToDelete.map((user) =>
        this.removeCalendarFromEvent(event._id, user.calendarId)
      );

      await Promise.all([...addOps, ...updateOps, ...deleteOps]);
    }

    if (calendarId) {
      const userCalendarIds = (
        await CalendarUser.find({
          userId,
        })
      ).map((uc) => uc.calendarId.toString());
      if (userCalendarIds.length != 0) {
        const oldCalendarRelation = await EventCalendar.findOne({
          eventId,
          calendarId: { $in: userCalendarIds },
        });
        if (
          oldCalendarRelation &&
          userCalendarIds.includes(calendarId) &&
          oldCalendarRelation.calendarId.toString() !== calendarIds
        ) {
          await this.removeCalendarFromEvent(
            eventId,
            oldCalendarRelation.calendarId
          );
          await this.addCalendarToEvent({
            eventId,
            calendarId: calendarId,
            role: oldCalendarRelation ? oldCalendarRelation.role : "organizer",
          });
        } else {
          throw new ApplicationError(
            "Insufficient permissions to change event"
          );
        }
      }
    }

    let eventObject = await Event.findById(event._id).lean();
    eventObject.inviteLink = `${process.env.ORIGIN}/event/${Cipher.encrypt(
      eventObject._id.toString()
    )}/invite`;
    return eventObject;
  }
  async acceptInvitation(user, eventId, calendarId) {
    const existingRelation = await this.findEventCalendar(eventId, calendarId);
    if (existingRelation) {
      return existingRelation;
    }
    const userCalendars = await CalendarUser.find({
      userId: user._id,
      calendarId,
    });

    const userCalendarRelationsToThisEvent = await EventCalendar.find({
      eventId,
      calendarId: { $in: userCalendars.map((uc) => uc.calendarId) },
    });

    if (userCalendarRelationsToThisEvent.length > 0) {
      await EventCalendar.deleteMany({
        eventId,
        calendarId: { $in: userCalendars.map((uc) => uc.calendarId) },
      });
    }

    return await this.addCalendarToEvent({
      eventId,
      calendarId,
      role: "attendee",
    });
  }
  async deleteEvent(eventId) {
    const event = await Event.findById(eventId);
    if (!event) throw new ApplicationError("Event not found");
    if (event.systemEvent) {
      throw new ApplicationError("System events cannot be deleted", 403);
    }
    await Event.findByIdAndDelete(eventId);
    await EventCalendar.deleteMany({ eventId });
    await EventAttendance.deleteMany({ eventId });
    return event;
  }
  async listIntegratedEvents(user, filter) {
    if (user.googleRefreshToken) {
      const googleCalendarEvents = await this.googleService.getGoogleEvents(
        filter.calendarIds,
        user._id.toString(),
        this.googleService.getUserAccessToken(user._id.toString()),
        user.googleRefreshToken,
        filter.startDate,
        filter.endDate
      );
      const googleEvents = googleCalendarEvents.map((e) => {
        return {
          _id: e.id,
          title: e.summary,
          description: e.description || "",
          startDate: e.start?.dateTime
            ? new Date(e.start.dateTime)
            : new Date(e.start.date),
          endDate: e.end?.dateTime
            ? new Date(e.end.dateTime)
            : new Date(e.end.date),
          fullDay: !!e.start.date,
          calendarId: e.organizer?.email,
          type: "event",
          source: "google",
          meetingLink: e.hangoutLink,
          googleApiData: e,
        };
      });
      return googleEvents;
    }
  }
  async listOurEvents(filter) {
    let { calendarIds, startDate, endDate, type } = filter;
    if (calendarIds instanceof String) {
      calendarIds = [calendarIds];
    }
    const calendarEvents = [];

    const calendarToEventsRelation = await EventCalendar.find({
      calendarId: { $in: calendarIds },
    });
    const addedEventsIds = calendarToEventsRelation.map((ec) =>
      ec.eventId.toString()
    );
    const addedEvents = await Event.find({
      _id: { $in: addedEventsIds },
      ...(type && { type }),
      $or: [
        {
          "recurring.pattern": "none",
          ...(startDate &&
            endDate && { startDate: { $gte: startDate, $lte: endDate } }),
        },
        {
          "recurring.pattern": { $ne: "none" },
          "recurring.startDate": { $lte: endDate },
          $or: [
            { "recurring.endDate": { $gte: startDate } },
            { "recurring.endDate": null },
          ],
        },
      ],
    }).lean();

    const sourceCalendarsOfAddedEvents = await Calendar.find({
      _id: {
        $in: [...new Set(addedEvents.map((e) => e.calendarId.toString()))],
      },
    });

    addedEvents.forEach((event) => {
      if (
        !calendarEvents.find((e) => e._id.toString() === event._id.toString())
      ) {
        const sourceCalendar = sourceCalendarsOfAddedEvents.find(
          (c) => c._id.toString() === event.calendarId.toString()
        );
        const eventCalendarRelation = calendarToEventsRelation.find(
          (ec) => ec.eventId.toString() === event._id.toString()
        );
        event.role = eventCalendarRelation ? eventCalendarRelation.role : null;
        event.calendarId = eventCalendarRelation.calendarId;

        calendarEvents.push(event);
      }
    });

    calendarEvents.forEach((event) => {
      const eventCalendarRelation = calendarToEventsRelation.find(
        (ec) => ec.eventId.toString() === event._id.toString()
      );
      event.role = eventCalendarRelation ? eventCalendarRelation.role : null;
    });

    const calendars = await EventCalendar.find({
      eventId: { $in: calendarEvents.map((e) => e._id) },
    });
    const userIds = await CalendarUser.find({
      calendarId: { $in: calendars.map((ec) => ec.calendarId) },
    });
    const users = await User.find({
      _id: { $in: userIds.map((u) => u.userId) },
    });
    const userInfo = calendars.map((ec) => {
      const cu = userIds.find(
        (u) => u.calendarId.toString() === ec.calendarId.toString()
      );
      return {
        eventId: ec.eventId.toString(),
        calendarId: ec.calendarId.toString(),
        role: ec.role,
        userId: cu ? cu.userId.toString() : null,
      };
    });

    calendarEvents.forEach((event) => {
      event.users = userInfo
        .filter((ui) => ui.eventId === event._id.toString())
        .map((ui) => {
          const user = users.find(
            (u) => u._id.toString() === ui.userId?.toString()
          );
          return {
            calendarId: ui.calendarId,
            role: ui.role,
            ...(user && user.toObject()),
          };
        });
      event.inviteLink = `${process.env.ORIGIN}/event/${Cipher.encrypt(
        event._id.toString()
      )}/invite`;
    });

    const eventIds = calendarEvents.map((e) => e._id);
    const allAttendance = await EventAttendance.find({
      eventId: { $in: eventIds },
    }).lean();

    let results = [];
    for (const event of calendarEvents) {
      if (event.recurring.pattern === "none") {
        const eventAttendance = allAttendance.filter(
          (a) =>
            a.eventId.toString() === event._id.toString() &&
            a.occurrenceDate === null
        );
        event.users = event.users.map((u) => {
          const att = eventAttendance.find(
            (a) => a.userId.toString() === u._id?.toString()
          );
          return { ...u, attend: att?.status || null };
        });
        results.push(event);
      } else {
        results = results.concat(
          this.generateOccurrences(event, startDate, endDate, allAttendance)
        );
      }
    }

    results.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    return results;
  }

  generateOccurrences(event, rangeStart, rangeEnd, allAttendance = []) {
    const occurrences = [];
    const {
      pattern,
      interval,
      startDate: recurringStart,
      endDate: recurringEnd,
      daysOfWeek,
    } = event.recurring;

    const rStart = new Date(rangeStart);
    const rEnd = new Date(rangeEnd);
    const eEnd = recurringEnd ? new Date(recurringEnd) : null;
    const effectiveEnd = eEnd && eEnd < rEnd ? eEnd : rEnd;

    const eventStart = new Date(event.startDate);
    const eventEnd = event.endDate ? new Date(event.endDate) : null;
    const duration = eventEnd ? eventEnd.getTime() - eventStart.getTime() : 0;
    const startHours = eventStart.getUTCHours();
    const startMinutes = eventStart.getUTCMinutes();
    const startSeconds = eventStart.getUTCSeconds();

    let nextDate = new Date(recurringStart || event.startDate);

    nextDate.setUTCHours(0, 0, 0, 0);

    const recurringStartDate = new Date(recurringStart || event.startDate);
    if (recurringStartDate.getUTCHours() >= 22) {
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    }

    while (nextDate <= effectiveEnd) {
      const dayMatches =
        !daysOfWeek ||
        daysOfWeek.length === 0 ||
        daysOfWeek.includes(nextDate.getUTCDay());
      if (nextDate >= rStart && dayMatches) {
        const occurrence = { ...event };
        const occStart = new Date(nextDate);
        occStart.setUTCHours(startHours, startMinutes, startSeconds, 0);
        occurrence.startDate = occStart;
        occurrence.endDate = new Date(occStart.getTime() + duration);
        occurrence.occurrenceDate = new Date(nextDate);

        const normalizedOcc = new Date(nextDate.toISOString().split("T")[0]);
        const eventAttendance = allAttendance.filter(
          (a) =>
            a.eventId.toString() === event._id.toString() &&
            a.occurrenceDate &&
            new Date(a.occurrenceDate).getTime() === normalizedOcc.getTime()
        );
        occurrence.users = event.users.map((u) => {
          const att = eventAttendance.find(
            (a) => a.userId.toString() === u._id?.toString()
          );
          return { ...u, attend: att?.status || null };
        });

        occurrences.push(occurrence);
      }
      nextDate = EventService.getRecurrentEventNextDate(
        event,
        nextDate,
        daysOfWeek
      );
      if (!nextDate || nextDate > effectiveEnd) break;
    }

    return occurrences;
  }

  static getRecurrentEventNextDate(event, fromDate, daysOfWeek) {
    const { pattern, interval, startDate, endDate } = event.recurring;
    let current = new Date(fromDate);
    const eEnd = endDate ? new Date(endDate) : null;

    if (eEnd && current > eEnd) return null;

    const step = interval || 1;

    if (daysOfWeek && daysOfWeek.length > 0 && pattern === "weekly") {
      current.setUTCDate(current.getUTCDate() + 1);
      while (!daysOfWeek.includes(current.getUTCDay())) {
        current.setUTCDate(current.getUTCDate() + 1);
        if (eEnd && current > eEnd) return null;
      }
      return current;
    }

    switch (pattern) {
      case "daily":
        current.setUTCDate(current.getUTCDate() + step);
        break;
      case "weekly":
        current.setUTCDate(current.getUTCDate() + step * 7);
        break;
      case "monthly":
        current.setUTCMonth(current.getUTCMonth() + step);
        break;
      case "yearly":
        current.setUTCFullYear(current.getUTCFullYear() + step);
        break;
      default:
        return null;
    }

    if (eEnd && current > eEnd) return null;
    return current;
  }

  async addCalendarToEvent({ eventId, calendarId, role }) {
    const eventCalendar = await EventCalendar.create({
      eventId,
      calendarId,
      role,
    });
    await eventCalendar.save();
    return eventCalendar;
  }
  async removeCalendarFromEvent(eventId, calendarId) {
    const eventCalendar = await EventCalendar.findOneAndDelete({
      eventId,
      calendarId,
    });
    return eventCalendar;
  }
  async updateEventCalendarRole(eventId, calendarId, role) {
    const eventCalendar = await EventCalendar.findOneAndUpdate(
      { eventId, calendarId },
      { role },
      { new: true }
    );
    return eventCalendar;
  }

  getRoleValue(role) {
    const roles = { organizer: 3, editor: 2, viewer: 1, attendee: 0 };
    return roles[role] || 0;
  }

  async getUserRights(eventId, userId) {
    const eventCalendars = await EventCalendar.find({ eventId });
    const calendarIds = eventCalendars.map((ec) => ec.calendarId);

    const userCalendars = await CalendarUser.find({
      userId,
      calendarId: { $in: calendarIds },
    });

    if (userCalendars.length === 0) return null;

    let maxRole = null;
    let maxRoleValue = -1;

    for (const uc of userCalendars) {
      const ec = eventCalendars.find(
        (e) => e.calendarId.toString() === uc.calendarId.toString()
      );
      if (!ec) continue;

      const ucValue = this.getRoleValue(uc.role);
      const ecValue = this.getRoleValue(ec.role);

      const effectiveValue = Math.min(ucValue, ecValue);

      if (effectiveValue > maxRoleValue) {
        maxRoleValue = effectiveValue;

        maxRole = ucValue < ecValue ? uc.role : ec.role;
      }
    }

    return maxRole;
  }
  async getUserEvents(userId) {
    const userCalendars = await CalendarUser.find({ userId });
    const calendarIds = userCalendars.map((uc) => uc.calendarId);

    return await EventCalendar.find({ calendarId: { $in: calendarIds } });
  }
  async getEventCalendars(eventId) {
    return await EventCalendar.find({ eventId });
  }
  async getEventUsers(eventId) {
    const eventCalendars = await EventCalendar.find({ eventId });
    const calendarIds = eventCalendars.map((ec) => ec.calendarId);
    const calendarUsers = await CalendarUser.find({
      calendarId: { $in: calendarIds },
    });
    return calendarUsers.map((cu) => ({
      ...cu.toObject(),
      role: eventCalendars.find(
        (ec) => ec.calendarId.toString() === cu.calendarId.toString()
      )?.role,
    }));
  }
  async findEventCalendar(eventId, calendarId) {
    return await EventCalendar.findOne({ eventId, calendarId });
  }

  async setAttendance(eventId, userId, status, occurrenceDate = null) {
    const normalizedDate = occurrenceDate
      ? new Date(new Date(occurrenceDate).toISOString().split("T")[0])
      : null;
    return await EventAttendance.findOneAndUpdate(
      { eventId, userId, occurrenceDate: normalizedDate },
      { status, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }

  async getAttendanceForEvents(eventIds, occurrenceDates = []) {
    const query = { eventId: { $in: eventIds } };
    if (occurrenceDates.length > 0) {
      const normalized = occurrenceDates.map(
        (d) => new Date(new Date(d).toISOString().split("T")[0])
      );
      query.$or = [
        { occurrenceDate: null },
        { occurrenceDate: { $in: normalized } },
      ];
    }
    return await EventAttendance.find(query).lean();
  }
}
