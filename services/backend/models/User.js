import mongoose from "mongoose";

const userShema = new mongoose.Schema({
  login: { type: String, required: true, unique: true },
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: false, select: false },
  country: { type: String, required: false },
  timezone: { type: String, default: "UTC" },
  createdAt: { type: Date, default: Date.now },
  confirmed: { type: Boolean, default: false },
  confirmationToken: { type: String, default: null, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  resetPasswordToken: { type: String, default: null, select: false },
  photoUrl: { type: String, default: "/api/static/defaultPicture.jpg" },
  googleId: { type: String, default: null, select: false, required: false },
  googleRefreshToken: {
    type: String,
    default: null,
    select: false,
    required: false,
  },
  googleCalendarSync: {
    type: Boolean,
    default: false,
    required: false,
  },
  __v: { type: Number, select: false },
});

export default mongoose.model("User", userShema);
