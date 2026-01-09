import Agenda from "agenda";
import Sockets from "./setupWebSockets.js";
import Event from "../models/Event.js";
import EventService from "../infrastructure/eventService.js";

class Scheduler {
  async setupScheduler() {
    if (this.agenda) return this.agenda;
    const mongoURL = process.env.MONGO_URL;
    this.agenda = new Agenda({
      db: { address: mongoURL, collection: "agendaJobs" },
      processEvery: "10 seconds",
    });
    this.agenda.define("sendEventReminder", async (job) => {
      const { userId, eventId, reminder, recurring } = job.attrs.data;
      const event = await Event.findById(eventId);
      Sockets.emitToUser(userId, "notification", {
        type: "reminder",
        event: event,
        reminder,
      });
      if (recurring && recurring.pattern !== "none") {
        const eventService = new EventService();
        const nextOccurrenceDate = eventService.getNextOccurrenceDate(
          event,
          new Date()
        );
        await this.agenda.schedule(nextOccurrenceDate, "sendEventReminder", {
          userId,
          eventId,
          reminder,
          recurring,
        });
      }
    });
    await this.agenda.start();

    return this.agenda;
  }

  async deleteOldReminders(eventId) {
    await this.agenda.cancel({
      name: "sendEventReminder",
      "data.eventId": eventId,
    });
  }

  async scheduleEventReminders(event, reminders, users) {
    reminders.forEach((reminder) => {
      const reminderTime = new Date(
        event.startDate.getTime() - reminder * 60000
      );
      if (reminderTime > new Date()) {
        users.forEach(async (user) => {
          await this.agenda.schedule(reminderTime, "sendEventReminder", {
            userId: user._id,
            eventId: event._id,
            reminder,
            recurring: event.recurring,
          });
        });
      }
    });
  }
}

export default new Scheduler();
