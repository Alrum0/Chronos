import mongoose from "mongoose";

const calendarSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  calendarId: { type: String, required: true },
  source: { type: String, required: true },
  overrides: { type: mongoose.Schema.Types.Mixed, required: true },
});
export default mongoose.model("CalendarOverrides", calendarSchema);
