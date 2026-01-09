import Calendar from "../models/Calendar.js";
import CalendarUser from "../models/CalendarUser.js";
import ApplicationError from "./ApplicationError.js";
import CalendarOvverridess from "../models/CalendarOvverrides.js";
import User from "../models/User.js";
import { getRandomColor } from "../utils/colors.js";

export default class CalendarService {
  constructor(calendarModel, calendarUserModel, calendarOvverridesModel) {
    this.calendarModel = calendarModel || Calendar;
    this.calendarUserModel = calendarUserModel || CalendarUser;
    this.calendarOvverridesModel =
      calendarOvverridesModel || CalendarOvverridess;
  }

  createDefaultCalendarForUser(user) {
    return this.createCalendar({
      title: `${user.fullName}'s primary calendar`,
      description: "This is your primary calendar.",
      authorId: user._id,
      publicEnum: "private",
      isDefault: true,
    });
  }
  async createCalendar({
    title,
    description,
    color,
    authorId,
    publicEnum = "private",
    isDefault = false,
    workspace = false,
    linkedTo = null,
    userIds = [],
  }) {
    const resolvedColor = color || getRandomColor();
    const calendar = new this.calendarModel({
      title,
      description,
      color: resolvedColor,
      authorId,
      public: publicEnum,
      defaultCalendar: isDefault,
      workspace,
      linkedTo,
    });
    if (!isDefault) {
      delete calendar.defaultCalendar;
    }

    await calendar.save();

    const authorCalendarUser = new this.calendarUserModel({
      userId: authorId,
      calendarId: calendar._id,
      role: "organizer",
    });
    await authorCalendarUser.save();

    for (const userId of userIds) {
      const calendarUser = new this.calendarUserModel({
        userId,
        calendarId: calendar._id,
        role: "attendee",
      });
      await calendarUser.save();
    }

    return calendar;
  }

  async getCalendarById(calendarId, userId) {
    const calendar = await this.calendarModel.findById(calendarId).lean();
    if (!calendar) throw new ApplicationError("Calendar not found", 404);

    if (calendar.systemCalendar) {
      calendar.users = [];
      return calendar;
    }

    const userIds = (await this.getCalendarUsers(calendarId)).map(
      (cu) => cu.userId
    );
    const users = await User.find({ _id: { $in: userIds } });
    calendar.users = users;

    if (calendar.workspace) {
      const linkedCalendars = await this.calendarModel.find({
        linkedTo: calendarId,
      });
      const linkedUserIds = linkedCalendars.map((lc) => lc.authorId.toString());

      const existingUserIds = users.map((u) => u._id.toString());
      const additionalUserIds = linkedUserIds.filter(
        (id) => !existingUserIds.includes(id)
      );
      if (additionalUserIds.length > 0) {
        const workspaceMembers = await User.find({
          _id: { $in: additionalUserIds },
        });
        calendar.workspaceMembers = workspaceMembers;
      } else {
        calendar.workspaceMembers = [];
      }
    }

    return calendar;
  }

  getDefaultCalendarForUser(userId) {
    return this.calendarModel.findOne({
      authorId: userId,
      defaultCalendar: true,
    });
  }

  async getCalendars(filters) {
    const userOwnCalendars = await this.calendarModel.find({
      authorId: filters.askerId,
    });

    const participatingCalendarUsers = await this.calendarUserModel
      .find({
        userId: filters.askerId,
      })
      .populate({
        path: "calendarId",
      });

    const participatingCalendars = participatingCalendarUsers
      .filter((cu) => cu.calendarId)
      .filter(
        (cu) => String(cu.calendarId.authorId) !== String(filters.askerId)
      )
      .map((cu) => ({
        calendarId: cu.calendarId,
      }));

    return {
      participating: participatingCalendars,
      myCalendars: userOwnCalendars,
    };
  }

  async updateCalendar(data) {
    const calendar = await this.calendarModel.findById(data.id);
    if (!calendar) throw new ApplicationError("Calendar not found", 404);

    if (calendar.systemCalendar) {
      throw new ApplicationError("System calendars cannot be modified", 403);
    }

    if (data.title !== undefined) calendar.title = data.title;
    if (data.description !== undefined) calendar.description = data.description;
    if (data.color !== undefined) calendar.color = data.color;
    if (data.public !== undefined) calendar.public = data.public;

    const addUpdatePromises = [];
    const removePromises = [];

    if (data.userIds) {
      for (const userAction of data.userIds) {
        if (userAction.action === "add") {
          addUpdatePromises.push(
            this.addUserToCalendar({
              calendar,
              ...userAction,
            })
          );
        } else if (userAction.action === "update") {
          addUpdatePromises.push(
            this.updateUserRoleInCalendar({
              calendar,
              ...userAction,
            })
          );
        }
      }
    }

    await Promise.all([...addUpdatePromises]);

    data.userIds
      ?.filter((u) => u.action === "remove")
      .forEach((userAction) => {
        removePromises.push(
          this.removeUserFromCalendar({
            calendar,
            ...userAction,
          })
        );
      });
    await Promise.all([...removePromises]);
    await calendar.save();
    return await this.calendarModel.findById(data.id);
  }

  async deleteCalendar(calendarId) {
    const calendar = await this.calendarModel.findById(calendarId);
    if (!calendar) throw new ApplicationError("Calendar not found", 404);
    if (calendar.defaultCalendar)
      throw new ApplicationError("Default calendar cannot be deleted", 400);
    if (calendar.systemCalendar)
      throw new ApplicationError("System calendars cannot be deleted", 403);

    await this.calendarModel.deleteOne({ _id: calendarId });
    await this.calendarUserModel.deleteMany({ calendarId });
  }
  async updateCalendarOvverrides(userId, id, source, data) {
    const allowedOvverride = ["color", "title"];
    const ovverride = await CalendarOvverridess.findOne({
      calendarId: id,
      source,
      userId,
    });
    data = Object.fromEntries(
      Object.entries(data).filter(([key]) => allowedOvverride.includes(key))
    );
    if (!ovverride) {
      const newOvverride = new this.calendarOvverridesModel({
        calendarId: id,
        source,
        userId,
        overrides: data,
      });
      await newOvverride.save();
    }
    return await this.calendarOvverridesModel.updateOne(
      { calendarId: id, source, userId },
      {
        $set: {
          overrides: data,
        },
      }
    );
  }

  async getCalendarOvverridesForUser(userId, source, ids) {
    return await this.calendarOvverridesModel.find({
      source,
      userId,
      calendarId: { $in: ids },
    });
  }

  async getCalendarUsers(calendarId) {
    return await this.calendarUserModel.find({ calendarId: calendarId });
  }
  async getUserRights(calendarId, userId) {
    const calendarUser = await this.calendarUserModel.findOne({
      calendarId: calendarId,
      userId: userId,
    });
    if (!calendarUser) return null;
    return calendarUser.role;
  }

  async findCalendarUser(calendarId, userId) {
    return await this.calendarUserModel.findOne({
      userId: userId,
      calendarId: calendarId,
    });
  }

  async removeUserFromCalendar({ calendar, userId }) {
    const calendarUser = await this.calendarUserModel.findOne({
      userId: userId,
      calendarId: calendar._id,
    });
    if (!calendarUser) {
      throw new ApplicationError("User not found in calendar", 404);
    }
    if (calendarUser.role === "organizer") {
      const organizerCount = await this.calendarUserModel.countDocuments({
        calendarId: calendar._id,
        role: "organizer",
      });
      if (organizerCount <= 1) {
        throw new ApplicationError(
          "Cannot remove the last organizer from the calendar",
          400
        );
      }
    }
    await this.calendarUserModel.deleteOne({
      userId: userId,
      calendarId: calendar._id,
    });
  }

  async addUserToCalendar({ calendar, userId, role }) {
    const existing = await this.calendarUserModel.findOne({
      userId: userId,
      calendarId: calendar._id,
    });
    if (existing && role != existing.role) {
      throw new ApplicationError(
        "User already in calendar, to change role use 'update' action",
        400
      );
    } else if (existing) return;

    const newCalendarUser = new this.calendarUserModel({
      userId: userId,
      calendarId: calendar._id,
      role: role,
    });
    await newCalendarUser.save();
  }

  async updateUserRoleInCalendar({ calendar, userId, role }) {
    const calendarUser = await this.calendarUserModel.findOne({
      userId: userId,
      calendarId: calendar._id,
    });
    if (!calendarUser) {
      throw new ApplicationError("User not found in calendar", 404);
    }
    if (role && calendarUser.role !== role) {
      calendarUser.role = role;
      await calendarUser.save();
    } else {
      throw new ApplicationError("Role is required for update action", 400);
    }
  }

  async removeWorkspaceMember({ workspaceCalendarId, userId }) {
    const linkedCalendar = await this.calendarModel.findOne({
      linkedTo: workspaceCalendarId,
      authorId: userId,
    });
    if (!linkedCalendar) {
      throw new ApplicationError("User is not a member of this workspace", 404);
    }

    await this.calendarModel.deleteOne({ _id: linkedCalendar._id });

    await this.calendarUserModel.deleteMany({ calendarId: linkedCalendar._id });

    await this.calendarUserModel.deleteOne({
      userId: userId,
      calendarId: workspaceCalendarId,
    });
  }
}
