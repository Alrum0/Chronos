import mongoose from "mongoose";

const eventAttendanceSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  occurrenceDate: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ["YES", "NO", "MAYBE"],
    required: true,
  },
  updatedAt: { type: Date, default: Date.now },
});

eventAttendanceSchema.index(
  { eventId: 1, userId: 1, occurrenceDate: 1 },
  { unique: true }
);

export default mongoose.model("EventAttendance", eventAttendanceSchema);
