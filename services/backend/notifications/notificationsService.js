import Sockets from "./setupWebSockets.js";
import Scheduler from "./scheduler.js";

export default class NotificationsService {
  constructor(emailService) {
    this.scheduler = Scheduler.setupScheduler();
    this.emailService = emailService;
  }

  async notifyEventCreated(eventId, users, event) {
    users.forEach(async (user) => {
      Sockets.emitToUser(user._id, "notification", { eventId, event });
    });
    users.forEach((user) => {
      this.emailService.sendEventCreatedEmail(
        user.email,
        event,
        user.timezone || "UTC"
      );
    });

    Scheduler.scheduleEventReminders(event, event.reminders, users);
  }

  async notifyEventUpdated(users, event, updatedData) {
    if (updatedData.calendarIds) {
      delete updatedData.calendarIds;
    }

    users.forEach((user) => {
      Sockets.emitToUser(user._id, "notification", {
        eventId: event._id,
        event,
        updatedData,
      });
    });

    await Scheduler.deleteOldReminders(event._id);
    await Scheduler.scheduleEventReminders(event, [...event.reminders], users);
  }

  async notifyEventDeleted(users, event) {
    users.forEach((user) => {
      Sockets.emitToUser(user._id, "notification", {
        type: "event_deleted",
        eventId: event._id,
        event,
      });
    });

    await Scheduler.deleteOldReminders(event._id);
  }

  async notifyUserLeftEvent(remainingUsers, leftUser, event) {
    remainingUsers.forEach((user) => {
      Sockets.emitToUser(user._id, "notification", {
        type: "event_updated",
        eventId: event._id,
        event,
        message: `${leftUser.fullName || leftUser.email} left the event`,
      });
    });
  }

  async notifyUserRemovedFromEvent(removedUsers, event) {
    removedUsers.forEach((user) => {
      Sockets.emitToUser(user._id, "notification", {
        type: "event_removed",
        eventId: event._id,
        event,
      });
    });
  }

  _formEventUpdatedNotificationForUser(event, updatedData, userId) {
    return {
      title: "Event Updated",
      description: `The event "${event.title}" has been updated.`,
      type: "event_updated",
      userId: userId,
      data: {
        eventId: event._id,
        updatedFields: updatedData,
      },
      createdAt: new Date(),
    };
  }
}
