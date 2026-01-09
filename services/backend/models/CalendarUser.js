import mongoose from "mongoose";

const calendarUserSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  calendarId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Calendar",
    required: true,
  },
  role: {
    type: String,
    enum: ["attendee", "editor", "organizer", "viewer"],
    default: "attendee",
  },
  addedAt: { type: Date, default: Date.now },
  __v: { type: Number, select: false },
});

export default mongoose.model("CalendarUser", calendarUserSchema);
