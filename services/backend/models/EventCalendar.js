import mongoose from "mongoose";

const eventCalendarSchema = new mongoose.Schema({
  calendarId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Calendar",
    required: true,
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  role: {
    type: String,
    enum: ["attendee", "editor", "organizer", "viewer"],
    default: "attendee",
  },
  addedAt: { type: Date, default: Date.now },
});

export default mongoose.model("EventCalendar", eventCalendarSchema);
