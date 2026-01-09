import createEventDTO from "../../../shared/dto/event/createEventDTO.js";
import updateEventDTO from "../../../shared/dto/event/updateEventDTO.js";
import getEventsDTO from "../../../shared/dto/event/getEventsDTO.js";
import ApplicationError from "../infrastructure/ApplicationError.js";
import { formatZodErorr } from "../middleware/errorHandler.js";
import User from "../models/User.js";
import Calendar from "../models/Calendar.js";
import Cipher from "../infrastructure/Cipher.js";
import CalendarUser from "../models/CalendarUser.js";
import mongoose from "mongoose";

export default class EventController {
  constructor(
    eventService,
    calendarService,
    notificationsService,
    googleService
  ) {
    this.eventService = eventService;
    this.calendarService = calendarService;
    this.notificationsService = notificationsService;
    this.googleService = googleService;
  }

  async create(req, res) {
    const result = createEventDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    try {
      const calendar = await this.calendarService.calendarModel.findById(
        result.data.calendarId
      );
      if (!calendar) {
        return res.status(404).json({ error: "Calendar not found" });
      }

      let effectiveCalendarId = result.data.calendarId;

      if (calendar.workspace) {
        const linkedCalendar = await this.calendarService.calendarModel.findOne(
          {
            linkedTo: calendar._id,
            authorId: req.user._id,
          }
        );
        if (linkedCalendar) {
          effectiveCalendarId = linkedCalendar._id;
        }
      }

      const userRights = await this.calendarService.getUserRights(
        effectiveCalendarId,
        req.user._id
      );
      if (userRights !== "organizer" && userRights !== "editor") {
        return res
          .status(403)
          .json({ error: "Calendar not found or access denied" });
      }

      if (result.data.participants) {
        for (const participant of result.data.participants) {
          if (participant.userId && !participant.calendarId) {
            if (calendar.workspace) {
              const participantLinkedCal =
                await this.calendarService.calendarModel.findOne({
                  linkedTo: calendar._id,
                  authorId: participant.userId,
                });
              if (participantLinkedCal) {
                participant.calendarId = participantLinkedCal._id;
                continue;
              }
            }

            if (calendar.linkedTo) {
              const participantLinkedCal =
                await this.calendarService.calendarModel.findOne({
                  linkedTo: calendar.linkedTo,
                  authorId: participant.userId,
                });
              if (participantLinkedCal) {
                participant.calendarId = participantLinkedCal._id;
                continue;
              }
            }

            const defaultCal =
              await this.calendarService.getDefaultCalendarForUser(
                participant.userId
              );
            participant.calendarId = defaultCal?._id;
          }
        }
      }

      const event = await this.eventService.createEvent({
        ...result.data,
        calendarId: effectiveCalendarId,
        authorId: req.user._id,
      });

      // Get all users who have access to this calendar
      const calendarUsers = await this.calendarService.getCalendarUsers(
        effectiveCalendarId
      );
      const allUserIds = calendarUsers.map((cu) => cu.userId);
      const allUsers = await User.find({ _id: { $in: allUserIds } });

      // Send notifications to all calendar users
      await this.notificationsService.notifyEventCreated(
        event._id,
        allUsers,
        event
      );

      const emailParticipants = [];
      if (result.data.participants) {
        result.data.participants.forEach((p) => {
          if (p.email) {
            emailParticipants.push(p.email);
          }
        });
      }

      const emailService = new (
        await import("../infrastructure/emailService.js")
      ).default();

      const creatorTimezone = req.user.timezone || "UTC";
      for (const email of emailParticipants) {
        await emailService.sendEventInvitationEmail(
          email,
          event,
          event.inviteLink,
          creatorTimezone
        );
      }

      event.role = "organizer";
      return res.status(201).json(event);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error creating event" });
    }
  }
  async publicGet(req, res) {
    try {
      const encryptedId = req.params.id;
      const decryptedId = Cipher.decrypt(encryptedId);
      const event = await this.eventService.getEvent(decryptedId);
      if (!event) {
        return res
          .status(404)
          .json({ error: "Event not found or access denied" });
      }

      return res.status(200).json(event);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching event" });
    }
  }
  async get(req, res) {
    try {
      const userRights = await this.eventService.getUserRights(
        req.params.id,
        req.user._id
      );
      if (!userRights) {
        return res
          .status(403)
          .json({ error: "Event not found or access denied" });
      }

      const event = await this.eventService.getEvent(req.params.id);
      const currentUser = event.users.find((ec) => ec._id == req.user.id);
      if (currentUser) {
        event.calendarId = currentUser.calendarId.toString();
        event.role = currentUser.role;
      }

      return res.status(200).json(event);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching event" });
    }
  }

  async acceptInvitation(req, res) {
    const encryptedId = req.params.id;
    try {
      const decryptedId = Cipher.decrypt(encryptedId);
      const event = await this.eventService.getEvent(decryptedId);
      if (!event) {
        return res
          .status(404)
          .json({ error: "Event not found or access denied" });
      }
      const calendarId = req.body.calendarId;
      const calendarUser = await this.calendarService.findCalendarUser(
        calendarId,
        req.user._id
      );
      if (!calendarUser) {
        return res
          .status(403)
          .json({ error: "Calendar not found or access denied" });
      }
      await this.eventService.acceptInvitation(
        req.user,
        decryptedId,
        calendarId
      );

      const eventCalendars = await this.eventService.getEventCalendars(
        decryptedId
      );
      const calendarUsers = (
        await CalendarUser.find({
          calendarId: { $in: eventCalendars.map((ec) => ec.calendarId) },
        })
          .populate("userId")
          .lean()
      ).map((cu) => cu.userId);

      const updatedEvent = await this.eventService.getEvent(decryptedId);
      await this.notificationsService.notifyEventUpdated(
        calendarUsers,
        event,
        updatedEvent
      );

      return res.status(200).json({ message: "Invitation accepted" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error accepting invitation" });
    }
  }

  async list(req, res) {
    const result = getEventsDTO.safeParse(req.query);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    try {
      let { calendarId, calendarIds, integrated } = result.data;
      if (typeof calendarIds === "string") {
        calendarIds = [calendarIds];
      }
      if (calendarId) {
        calendarIds = calendarIds || [];
        calendarIds.push(calendarId);
      }
      if (!calendarIds) {
        calendarIds = [];
        if (calendarId) {
          calendarIds.push(calendarId);
        }
      }
      result.data.calendarIds = calendarIds;

      if (integrated === "true") {
        try {
          const googleEvents = await this.eventService.listIntegratedEvents(
            req.user,
            result.data
          );
          return res.status(200).json(googleEvents);
        } catch (err) {
          console.error("Error fetching Google Events:", err);
          return res
            .status(500)
            .json({ error: "Error fetching Google Events" });
        }
      }

      const calendarUsers = await Promise.all(
        calendarIds.map((calendarId) =>
          this.calendarService.findCalendarUser(calendarId, req.user._id)
        )
      );
      const accessibleCalendarIds = calendarUsers.filter((cu) => cu !== null);
      if (accessibleCalendarIds.length === 0) {
        return res
          .status(403)
          .json({ error: "Calendar not found or access denied" });
      }
      let events = await this.eventService.listOurEvents(
        result.data,
        req.user._id
      );
      events = events || [];

      return res.status(200).json(events);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching events" });
    }
  }

  async update(req, res) {
    const result = updateEventDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    try {
      const userRights = await this.eventService.getUserRights(
        req.params.id,
        req.user._id
      );

      if (userRights == "attendee") {
        result.data = { calendarId: result.data.calendarId };
        if (!result.data.calendarId) delete result.data.calendarId;
      } else if (userRights !== "organizer" && userRights !== "editor") {
        return res
          .status(403)
          .json({ error: "Forbidden: Only organizers can update the event" });
      }

      const emailParticipants = [];
      if (result.data.calendarIds) {
        for (const participant of result.data.calendarIds) {
          if (participant.userId && !participant.calendarId) {
            const defaultCal =
              await this.calendarService.getDefaultCalendarForUser(
                participant.userId
              );
            participant.calendarId = defaultCal?._id;
          }
        }
        result.data.calendarIds = result.data.calendarIds.filter((p) => {
          if (p.email && !p.calendarId) {
            emailParticipants.push(p.email);
            return false;
          }
          return true;
        });
      }

      let removedUsers = [];
      if (result.data.calendarIds) {
        const existingEventCalendars =
          await this.eventService.getEventCalendars(req.params.id);
        const newCalendarIds = result.data.calendarIds
          .map((c) => c.calendarId?.toString())
          .filter(Boolean);
        const calendarsToRemove = existingEventCalendars.filter(
          (ec) => !newCalendarIds.includes(ec.calendarId.toString())
        );
        if (calendarsToRemove.length > 0) {
          const removedCalendarUsers = await CalendarUser.find({
            calendarId: { $in: calendarsToRemove.map((ec) => ec.calendarId) },
          })
            .populate("userId")
            .lean();
          removedUsers = removedCalendarUsers.map((cu) => cu.userId);
        }
      }

      let event = await this.eventService.updateEvent(
        req.user._id,
        req.params.id,
        result.data
      );

      if (emailParticipants.length > 0) {
        const emailService = new (
          await import("../infrastructure/emailService.js")
        ).default();
        const eventWithLink = await this.eventService.getEvent(req.params.id);

        const senderTimezone = req.user.timezone || "UTC";
        for (const email of emailParticipants) {
          await emailService.sendEventInvitationEmail(
            email,
            eventWithLink,
            eventWithLink.inviteLink,
            senderTimezone
          );
        }
      }

      const eventCalendars = await this.eventService.getEventCalendars(
        event._id
      );
      const calendarUsers = await CalendarUser.find({
        calendarId: { $in: eventCalendars.map((ec) => ec.calendarId) },
      })
        .populate("userId")
        .lean();
      const users = calendarUsers.map((cu) => cu.userId);
      const updatedEvent = await this.eventService.getEvent(req.params.id);
      await this.notificationsService.notifyEventUpdated(
        users,
        updatedEvent,
        result.data
      );

      if (removedUsers.length > 0) {
        await this.notificationsService.notifyUserRemovedFromEvent(
          removedUsers,
          updatedEvent
        );
      }

      return res.status(200).json(event);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error updating event" });
    }
  }

  async delete(req, res) {
    try {
      const userRights = await this.eventService.getUserRights(
        req.params.id,
        req.user._id
      );
      if (userRights !== "organizer") {
        return res
          .status(403)
          .json({ error: "Forbidden: Only organizers can delete the event" });
      }
      const eventCalendars = await this.eventService.getEventCalendars(
        req.params.id
      );
      const calendarUsers = (
        await CalendarUser.find({
          calendarId: { $in: eventCalendars.map((ec) => ec.calendarId) },
        })
          .populate("userId")
          .lean()
      ).map((cu) => cu.userId);
      const event = await this.eventService.deleteEvent(req.params.id);
      await this.notificationsService.notifyEventDeleted(calendarUsers, event);
      return res.status(200).json(event);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error deleting event" });
    }
  }

  async leave(req, res) {
    try {
      const userRights = await this.eventService.getUserRights(
        req.params.id,
        req.user._id
      );
      if (!userRights) {
        return res
          .status(403)
          .json({ error: "You are not part of this event" });
      }
      if (userRights === "organizer") {
        return res.status(403).json({
          error: "Organizers cannot leave the event. Delete it instead.",
        });
      }

      const userCalendarIds = (
        await CalendarUser.find({ userId: req.user._id })
      ).map((cu) => cu.calendarId.toString());

      const eventCalendars = await this.eventService.getEventCalendars(
        req.params.id
      );

      for (const ec of eventCalendars) {
        if (userCalendarIds.includes(ec.calendarId.toString())) {
          await this.eventService.removeCalendarFromEvent(
            req.params.id,
            ec.calendarId
          );
        }
      }

      const remainingEventCalendars = await this.eventService.getEventCalendars(
        req.params.id
      );
      const remainingCalendarUsers = await CalendarUser.find({
        calendarId: { $in: remainingEventCalendars.map((ec) => ec.calendarId) },
      })
        .populate("userId")
        .lean();
      const remainingUsers = remainingCalendarUsers.map((cu) => cu.userId);
      const event = await this.eventService.getEvent(req.params.id);
      await this.notificationsService.notifyUserLeftEvent(
        remainingUsers,
        req.user,
        event
      );

      return res.status(200).json({ message: "Successfully left the event" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error leaving event" });
    }
  }

  async createTask(req, res) {
    req.body.type = "task";
    return this.create(req, res);
  }

  async listTasks(req, res) {
    req.query.type = "task";
    return this.list(req, res);
  }

  async updateTask(req, res) {
    req.body.type = "task";
    return this.update(req, res);
  }

  async deleteTask(req, res) {
    return this.delete(req, res);
  }

  async setAttendance(req, res) {
    try {
      const { status, occurrenceDate } = req.body;
      if (!["YES", "NO", "MAYBE"].includes(status)) {
        return res.status(400).json({ error: "Invalid attendance status" });
      }

      const userRights = await this.eventService.getUserRights(
        req.params.id,
        req.user._id
      );
      if (!userRights) {
        return res
          .status(403)
          .json({ error: "Event not found or access denied" });
      }

      await this.eventService.setAttendance(
        req.params.id,
        req.user._id,
        status,
        occurrenceDate || null
      );

      const eventCalendars = await this.eventService.getEventCalendars(
        req.params.id
      );
      const calendarUsers = (
        await CalendarUser.find({
          calendarId: { $in: eventCalendars.map((ec) => ec.calendarId) },
        })
          .populate("userId")
          .lean()
      ).map((cu) => cu.userId);
      const event = await this.eventService.getEvent(req.params.id);
      await this.notificationsService.notifyEventUpdated(calendarUsers, event, {
        attendance: { userId: req.user._id, status },
      });

      return res.status(200).json({ message: "Attendance updated", status });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error updating attendance" });
    }
  }

  async getUserVisibleEvents(req, res) {
    const targetUserId = req.params.userId;
    const { startDate, endDate } = req.query;
    const currentUserId = req.user._id;

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    try {
      const visibleCalendarIds = [];

      const publicCalendars = await Calendar.find({
        authorId: targetUserId,
        public: "public",
      });

      publicCalendars.forEach((cal) => visibleCalendarIds.push(cal._id));

      const myCalendarUserEntries = await CalendarUser.find({
        userId: currentUserId,
      });
      const myCalendarIds = myCalendarUserEntries.map((cu) => cu.calendarId);

      const myLinkedCalendars = await Calendar.find({
        _id: { $in: myCalendarIds },
        linkedTo: { $exists: true, $ne: null },
      });
      const myWorkspaceIds = myLinkedCalendars.map((c) =>
        c.linkedTo.toString()
      );

      const myWorkspaces = await Calendar.find({
        _id: { $in: myCalendarIds },
        workspace: true,
      });
      myWorkspaces.forEach((w) => {
        if (!myWorkspaceIds.includes(w._id.toString())) {
          myWorkspaceIds.push(w._id.toString());
        }
      });

      const targetLinkedCalendars = await Calendar.find({
        authorId: targetUserId,
        linkedTo: { $in: myWorkspaceIds },
      });

      targetLinkedCalendars.forEach((cal) => visibleCalendarIds.push(cal._id));

      const targetWorkspaces = await Calendar.find({
        authorId: targetUserId,
        workspace: true,
        _id: { $in: myWorkspaceIds },
      });

      targetWorkspaces.forEach((cal) => visibleCalendarIds.push(cal._id));

      if (visibleCalendarIds.length === 0) {
        return res.status(200).json({ events: [] });
      }

      const events = await this.eventService.listOurEvents({
        calendarIds: visibleCalendarIds,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });

      const calendarMap = new Map();
      const allCalendars = [
        ...publicCalendars,
        ...targetLinkedCalendars,
        ...targetWorkspaces,
      ];
      allCalendars.forEach((cal) => calendarMap.set(cal._id.toString(), cal));

      const eventsWithColor = events.map((event) => {
        const calendar = calendarMap.get(event.calendarId?.toString());
        return {
          ...event,
          color: event.color || calendar?.color || "#a8c7fa",
          calendarTitle: calendar?.title,
          isPeopleEvent: true,
        };
      });

      return res.status(200).json({ events: eventsWithColor });
    } catch (error) {
      console.error("Error fetching user visible events:", error);
      return res
        .status(500)
        .json({ error: "Error fetching user visible events" });
    }
  }
}
