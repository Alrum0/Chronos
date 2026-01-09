import mongoose from "mongoose";
import z from "zod";

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ["meeting", "task", "reminder", "event"],
    default: "meeting",
  },
  completed: { type: Boolean, default: false },
  description: { type: String, required: false },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: false, default: null },
  fullDay: { type: Boolean, default: false },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
  recurring: {
    interval: { type: Number, default: 0 },
    daysOfWeek: [{ type: Number }],
    startDate: { type: Date },
    endDate: { type: Date },
    pattern: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly", "yearly"],
      default: "none",
    },
  },
  reminders: { type: [Number], default: [0, 15] },

  color: { type: String, require: false },
  calendarId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Calendar",
    required: true,
  },
  meetingLink: { type: String, default: "" },
  inviteLink: { type: String, default: "" },
  systemEvent: { type: Boolean, default: false },
});

export default mongoose.model("Event", eventSchema);
