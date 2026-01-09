import mongoose from "mongoose";

const calendarSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: false },
  color: { type: String, default: "#3788d8" },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  public: {
    type: String,
    enum: ["private", "public"],
    default: "private",
  },
  workspace: { type: Boolean, default: false },
  linkedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Calendar",
    default: null,
  },
  createdAt: { type: Date, default: Date.now },
  defaultCalendar: { type: Boolean, default: false, required: false },
  systemCalendar: { type: Boolean, default: false },
  countryCode: { type: String, default: null },
  __v: { type: Number, select: false },
});

export default mongoose.model("Calendar", calendarSchema);
