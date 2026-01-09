import {
  registerUserDTO,
  loginUserDTO,
  confirmUserDTO,
  resetPasswordDTO,
  updateUserDTO,
} from "../../../shared/dto/user/index.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import EmailService from "../infrastructure/emailService.js";
import holidayService from "../infrastructure/holidayService.js";
import User from "../models/User.js";
import CalendarUser from "../models/CalendarUser.js";
import EventCalendar from "../models/EventCalendar.js";
import bcrypt from "bcryptjs";
import fs from "fs";
import { formatZodErorr } from "../middleware/errorHandler.js";
import Cipher from "../infrastructure/Cipher.js";
import Calendar from "../models/Calendar.js";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export default class UserController {
  constructor(userService, calendarService, googleService) {
    this.userService = userService;
    this.calendarService = calendarService;
    this.googleService = googleService;
    this.emailService = new EmailService();
  }

  async register(req, res) {
    const result = registerUserDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const { login, fullName, email, password, country, timezone } = result.data;

    const sameLogin = await User.findOne({ login });
    if (sameLogin)
      return res.status(400).json({ error: "Login already in use" });

    const sameEmail = await User.findOne({ email });
    if (sameEmail)
      return res.status(400).json({ error: "Email already in use" });

    try {
      const user = await this.userService.createUser({
        login,
        fullName,
        email,
        password,
        country,
        timezone,
      });

      const calendar = await this.calendarService.createDefaultCalendarForUser(
        user
      );

      if (country) {
        try {
          await holidayService.subscribeUserToHolidayCalendar(
            user._id,
            country
          );
        } catch (e) {
          console.error("Holiday subscription at registration failed:", e);
        }
      }

      const confirmationToken = crypto.randomBytes(32).toString("hex");
      user.confirmationToken = confirmationToken;
      await user.save();

      this.emailService.sendConfirmationEmail(
        email,
        user._id,
        confirmationToken
      );

      res.status(201).json({
        message: "User registered successfully, confirmation email was sent",
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Error registering user" });
    }
  }

  async confirmAccount(req, res) {
    const result = confirmUserDTO.safeParse(req.query);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const { userId, token } = result.data;

    const user = await User.findOne({ _id: userId }).select(
      "+confirmationToken"
    );

    if (!user) return res.status(404).json({ error: "User not found" });

    if (!user.confirmationToken)
      return res.status(400).json({ error: "No confirmation token found" });

    if (user.confirmationToken !== token)
      return res.status(400).json({ error: "Invalid confirmation token" });

    if (user.confirmed)
      return res.status(400).json({ error: "Account already confirmed" });

    user.confirmed = true;
    user.confirmationToken = null;
    await user.save();

    return res.status(200).json({ message: "Account confirmed successfully" });
  }

  async getUserById(req, res) {
    const userId = req.params.id;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    try {
      const user = await User.findById(userId).select(
        "_id login fullName email photoUrl createdAt"
      );

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      return res.status(200).json(user);
    } catch (error) {
      console.error("Error fetching user by ID:", error);
      return res.status(500).json({ error: "Error fetching user" });
    }
  }

  async login(req, res) {
    const result = loginUserDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const { login, password } = result.data;

    const user = await (login.includes("@")
      ? User.findOne({ email: login })
      : User.findOne({ login })
    ).select("+password +tokenVersion +confirmed");

    if (!user) return res.status(404).json({ error: "User not found" });

    const isPasswordValid = bcrypt.compareSync(password, user.password);

    if (!user.confirmed)
      return res.status(400).json({ error: "Account is not confirmed" });

    if (!isPasswordValid)
      return res.status(400).json({ error: "Invalid password" });

    const token = jwt.sign(
      { userId: user._id, version: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const renewToken = jwt.sign(
      { userId: user._id, version: user.tokenVersion },
      process.env.JWT_RENEW_SECRET,
      { expiresIn: "7d" }
    );

    const cookieOpts = getCookieOptions();
    return res
      .status(200)
      .cookie("token", token, cookieOpts)
      .cookie("renewToken", renewToken, cookieOpts)
      .json({ token, renewToken });
  }

  async renewToken(req, res) {
    const renewToken = req.cookies.renewToken;

    if (!renewToken)
      return res.status(401).json({ error: "No renew token provided" });

    try {
      const decoded = jwt.verify(renewToken, process.env.JWT_RENEW_SECRET);
      const dbUser = await User.findById(decoded.userId).select(
        "+tokenVersion"
      );

      if (!dbUser) return res.status(404).json({ error: "User not found" });

      if (dbUser.tokenVersion !== decoded.version)
        return res.status(401).json({ error: "Token version mismatch" });

      const newToken = jwt.sign(
        { userId: decoded.userId, version: decoded.version },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );
      const newRenewToken = jwt.sign(
        { userId: decoded.userId, version: decoded.version },
        process.env.JWT_RENEW_SECRET,
        { expiresIn: "7d" }
      );
      const cookieOpts = getCookieOptions();
      return res
        .status(200)
        .cookie("token", newToken, cookieOpts)
        .cookie("renewToken", newRenewToken, cookieOpts)
        .json({ token: newToken, renewToken: newRenewToken });
    } catch (error) {
      return res.status(401).json({ error: "Invalid renew token" });
    }
  }

  async requestResetPassword(req, res) {
    const result = resetPasswordDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });
    const { email } = result.data;

    const user = await User.findOne({ email }).select("+resetPasswordToken");
    if (!user) return res.status(404).json({ error: "User not found" });
    if (user.googleId)
      return res.status(400).json({
        error: "Password reset is not available for Google OAuth users",
      });

    user.resetPasswordToken = crypto.randomUUID();
    await user.save();

    const token = jwt.sign(
      { userId: user._id, resetToken: user.resetPasswordToken },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    await this.emailService.sendResetPasswordEmail(email, token);

    return res
      .status(200)
      .json({ message: "Password reset link has been sent to your email" });
  }

  async resetPassword(req, res) {
    const { token, newPassword } = req.body;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select(
        "+resetPasswordToken +tokenVersion +password"
      );

      if (!user || user.resetPasswordToken !== decoded.resetToken)
        return res
          .status(400)
          .json({ error: "Invalid or expired reset token" });

      user.password = bcrypt.hashSync(newPassword, 10);
      user.tokenVersion += 1;
      user.resetPasswordToken = null;
      await user.save();

      return res
        .status(200)
        .json({ message: "Password has been reset successfully" });
    } catch (error) {
      return res.status(400).json({ error: "Invalid or expired reset token" });
    }
  }
  async me(req, res) {
    const id = req.userId || req.user._id;

    const user = await User.findById(id);

    if (!user) return res.status(404).json({ error: "User not found" });

    const defaultCalendar =
      await this.calendarService.getDefaultCalendarForUser(user._id);

    return res
      .status(200)
      .json({ ...user.toObject(), defaultCalendar: defaultCalendar });
  }

  async searchUsers(req, res) {
    const { query } = req.query;
    if (query === undefined || query.trim() === "" || query.trim().length < 3) {
      return res.status(400).json({
        error:
          "Query parameter is required, and must be at least 3 characters long",
      });
    }
    const users = await User.find({
      $or: [
        { login: { $regex: query, $options: "i" } },
        { fullName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    });

    return res.status(200).json({ users });
  }

  async searchEventParticipants(req, res) {
    const { query, calendarId } = req.query;
    const userId = req.user._id;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        error: "Query must be at least 2 characters long",
      });
    }

    try {
      const searchPattern = new RegExp(query, "i");
      const allMatchedUserIds = new Set();

      if (calendarId) {
        const calendar = await Calendar.findById(calendarId);
        if (calendar) {
          const calendarMembers = await CalendarUser.find({ calendarId })
            .populate("userId")
            .lean();
          calendarMembers.forEach((cm) => {
            if (cm.userId && cm.userId._id.toString() !== userId.toString()) {
              allMatchedUserIds.add(cm.userId._id.toString());
            }
          });

          if (calendar.linkedTo) {
            const linkedCalendars = await Calendar.find({
              linkedTo: calendar.linkedTo,
            });
            for (const lc of linkedCalendars) {
              if (lc.authorId.toString() !== userId.toString()) {
                allMatchedUserIds.add(lc.authorId.toString());
              }
            }

            const workspaceMembers = await CalendarUser.find({
              calendarId: calendar.linkedTo,
            })
              .populate("userId")
              .lean();
            workspaceMembers.forEach((wm) => {
              if (wm.userId && wm.userId._id.toString() !== userId.toString()) {
                allMatchedUserIds.add(wm.userId._id.toString());
              }
            });
          }

          if (calendar.workspace) {
            const linkedCalendars = await Calendar.find({
              linkedTo: calendar._id,
            });
            for (const lc of linkedCalendars) {
              if (lc.authorId.toString() !== userId.toString()) {
                allMatchedUserIds.add(lc.authorId.toString());
              }
            }
          }
        }
      }

      const userCalendars = await CalendarUser.find({
        userId,
        role: { $ne: "viewer" },
      });
      const calendarIds = userCalendars.map((uc) => uc.calendarId);

      const userLinkedCalendars = await Calendar.find({
        authorId: userId,
        linkedTo: { $ne: null },
      });

      const linkedCalendarWorkspaces = userLinkedCalendars.map(
        (lc) => lc.linkedTo
      );
      const workspaceLinkedCalendars = await Calendar.find({
        linkedTo: { $in: linkedCalendarWorkspaces },
      });

      calendarIds.push(...linkedCalendarWorkspaces);

      calendarIds.push(...workspaceLinkedCalendars.map((lc) => lc._id));

      const sharedEventCalendars = await EventCalendar.find({
        calendarId: { $in: calendarIds },
      }).select("eventId");
      const sharedEventIds = sharedEventCalendars.map((ec) => ec.eventId);

      const otherEventCalendars = await EventCalendar.find({
        eventId: { $in: sharedEventIds },
      }).select("calendarId");
      const otherCalendarIds = otherEventCalendars.map((ec) => ec.calendarId);

      const otherUsers = await CalendarUser.find({
        calendarId: { $in: otherCalendarIds },
        userId: { $ne: userId },
      })
        .populate("userId")
        .lean();

      otherUsers.forEach((cu) => {
        if (cu.userId) {
          allMatchedUserIds.add(cu.userId._id.toString());
        }
      });

      const allUsers = await User.find({
        _id: { $in: Array.from(allMatchedUserIds) },
      }).lean();

      const matchedUsers = allUsers.filter(
        (user) =>
          searchPattern.test(user.login) ||
          searchPattern.test(user.fullName) ||
          searchPattern.test(user.email)
      );

      let workspaceId = null;
      if (calendarId) {
        const calendar = await Calendar.findById(calendarId);
        if (calendar) {
          if (calendar.workspace) {
            workspaceId = calendar._id;
          } else if (calendar.linkedTo) {
            workspaceId = calendar.linkedTo;
          }
        }
      }

      const usersWithCalendar = await Promise.all(
        matchedUsers.map(async (user) => {
          if (workspaceId) {
            const linkedCalendar = await Calendar.findOne({
              linkedTo: workspaceId,
              authorId: user._id,
            });
            const workspaceCalendar = await Calendar.findOne({
              _id: workspaceId,
            });
            if (linkedCalendar) {
              return { ...user, defaultCalendar: linkedCalendar };
            }
            if (workspaceCalendar) {
              return { ...user, defaultCalendar: workspaceCalendar };
            }
          }

          const defaultCalendar =
            await this.calendarService.getDefaultCalendarForUser(user._id);
          return { ...user, defaultCalendar };
        })
      );

      return res.status(200).json({ users: usersWithCalendar });
    } catch (error) {
      console.error("Error searching event participants:", error);
      return res
        .status(500)
        .json({ error: "Error searching event participants" });
    }
  }

  async oauthGoogleLogin(req, res) {
    const { code, timezone } = req.query;
    if (!code)
      return res.status(400).json({ error: "Authorization code is required" });

    const userInfo = await this.userService.getGoogleUserInfo(code);

    const {
      email,
      name: fullName,
      sub: googleId,
      picture,
      accessToken,
      refreshToken,
    } = userInfo;

    let encryptRefreshToken = null;
    if (refreshToken) {
      encryptRefreshToken = Cipher.encrypt(refreshToken);
    }

    const pictureRequest = await fetch(picture);
    if (!pictureRequest.ok) {
      return res
        .status(400)
        .json({ error: "Failed to fetch Google profile photo" });
    }
    const pictureBuffer = await pictureRequest.arrayBuffer();
    const contentType =
      pictureRequest.headers.get("content-type") || "image/jpeg";
    const extension = contentType.split("/")[1] || "jpg";

    const pictureUrl = `/api/static/profile_pictures/${googleId}.${extension}`;
    fs.writeFileSync(
      `${process.env.STATIC_FOLDER_PATH}/profile_pictures/${googleId}.${extension}`,
      Buffer.from(pictureBuffer)
    );

    let user = await User.findOne({ email }).select("+googleId +confirmed");

    if (user) {
      if (user.googleId && user.googleId !== googleId) {
        return res
          .status(400)
          .json({ error: "Google ID does not match the existing user" });
      } else {
        if (encryptRefreshToken) {
          user.googleRefreshToken = encryptRefreshToken;
          user.googleId = googleId;
        }
        await user.save();
      }
    } else {
      user = new User({
        login: email.split("@")[0],
        fullName,
        email,
        googleId,
        confirmed: true,
        photoUrl: pictureUrl,
        googleRefreshToken: encryptRefreshToken,
        timezone: timezone || "UTC",
      });
      await user.save();

      const calendar = await this.calendarService.createDefaultCalendarForUser(
        user
      );
    }
    this.googleService.saveUserAccessToken(user._id, accessToken);

    const token = jwt.sign(
      { userId: user._id, version: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const renewToken = jwt.sign(
      { userId: user._id, version: user.tokenVersion },
      process.env.JWT_RENEW_SECRET,
      { expiresIn: "7d" }
    );
    const cookieOpts = getCookieOptions();
    return res
      .cookie("token", token, cookieOpts)
      .cookie("renewToken", renewToken, cookieOpts)
      .json({ token });
  }

  async toggleGoogleSync(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.findById(userId).select("+googleRefreshToken");

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (!user.googleRefreshToken) {
        const link = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}&response_type=code&scope=openid%20email%20profile%20https://www.googleapis.com/auth/calendar.readonly&access_type=offline&prompt=consent&state=sync`;
        return res.status(200).json({ requiresAuth: true, authUrl: link });
      }

      user.googleCalendarSync = !user.googleCalendarSync;
      await user.save();

      return res.status(200).json({
        message: "Google Calendar sync toggled",
        googleCalendarSync: user.googleCalendarSync,
      });
    } catch (error) {
      console.error("Toggle sync error:", error);
      return res.status(500).json({ error: "Error toggling sync" });
    }
  }

  async setGoogleSync(req, res) {
    try {
      const userId = req.user.id;
      const { enabled } = req.body;
      const user = await User.findById(userId).select("+googleRefreshToken");

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (enabled && !user.googleRefreshToken) {
        const link = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}&response_type=code&scope=openid%20email%20profile%20https://www.googleapis.com/auth/calendar.readonly&access_type=offline&prompt=consent&state=sync`;
        return res.status(200).json({ requiresAuth: true, authUrl: link });
      }

      user.googleCalendarSync = enabled;
      await user.save();

      return res.status(200).json({
        message: enabled
          ? "Google Calendar sync enabled"
          : "Google Calendar sync disabled",
        googleCalendarSync: user.googleCalendarSync,
      });
    } catch (error) {
      console.error("Set sync error:", error);
      return res.status(500).json({ error: "Error setting sync" });
    }
  }

  async getGoogleSyncStatus(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.findById(userId).select("+googleRefreshToken");

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      return res.status(200).json({
        googleCalendarSync: user.googleCalendarSync || false,
        hasGoogleAccount: !!user.googleRefreshToken,
      });
    } catch (error) {
      console.error("Get sync status error:", error);
      return res.status(500).json({ error: "Error getting sync status" });
    }
  }

  async updateUser(req, res) {
    const result = updateUserDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const updateData = { ...result.data, id: req.userId };

    if (req.file) {
      updateData.photoUrl = req.file.path.replace(
        process.env.STATIC_FOLDER_PATH,
        "/api/static"
      );
    }

    try {
      if (updateData.country) {
        try {
          await holidayService.subscribeUserToHolidayCalendar(
            req.userId,
            updateData.country
          );
        } catch (e) {
          console.error("Holiday subscription failed:", e);
        }
      }
      const updatedUser = await this.userService.updateUser(updateData);
      return res.status(200).json({ user: updatedUser });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }
}
