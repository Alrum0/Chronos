import {
  createCalendarDTO,
  getCalendarsDTO,
  updateCalendarDTO,
} from "../../../shared/dto/calendar/index.js";
import ApplicationError from "../infrastructure/ApplicationError.js";
import holidayService from "../infrastructure/holidayService.js";
import Cipher from "../infrastructure/Cipher.js";
import CalendarUser from "../models/CalendarUser.js";
import { formatZodErorr } from "../middleware/errorHandler.js";

export default class CalendarController {
  constructor(calendarService, googleService) {
    this.calendarService = calendarService;
    this.googleService = googleService;
  }

  async create(req, res) {
    const result = createCalendarDTO.safeParse(req.body);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const data = result.data;

    try {
      const calendar = await this.calendarService.createCalendar({
        title: data.title,
        description: data.description,
        color: data.color,
        authorId: req.user._id,
        userIds: data.userIds,
        workspace: data.workspace || false,
      });
      return res.status(201).json(calendar);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error creating calendar" });
    }
  }

  async getAll(req, res) {
    const result = getCalendarsDTO.safeParse(req.query);
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const filters = result.data;
    filters.askerId = req.user._id;

    try {
      const calendars = await this.calendarService.getCalendars(filters);
      return res.status(200).json(calendars);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching calendars" });
    }
  }
  async getIntegrated(req, res) {
    const user = req.user;

    try {
      let calendars = [];
      if (user.googleId) {
        const googleCalendars = await this.googleService.getGoogleCalendars(
          user._id,
          user.googleAccessToken,
          user.googleRefreshToken
        );
        const convertedCalendars = googleCalendars.map((gc) =>
          this.googleService.googleCalendarToOurCalendar(gc)
        );
        const ovverrides =
          await this.calendarService.getCalendarOvverridesForUser(
            user._id,
            "google",
            convertedCalendars.map((c) => c._id)
          );
        for (const calendar of convertedCalendars) {
          const ovverride = ovverrides.find(
            (o) => o.calendarId === calendar._id
          )?.overrides;
          if (ovverride) {
            if (ovverride.title !== undefined) calendar.title = ovverride.title;
            if (ovverride.color !== undefined) calendar.color = ovverride.color;
          }
          calendars.push(calendar);
        }
      }
      return res.status(200).json(calendars);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res
        .status(500)
        .json({ error: "Error fetching integrated calendars" });
    }
  }

  async getById(req, res) {
    const calendarId = req.params.id;
    const userId = req.user._id;

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        userId
      );
      const inviteLink = `${
        process.env.ORIGIN
      }/calendar/invite/${encodeURIComponent(Cipher.encrypt(calendarId))}`;
      calendar.inviteLink = inviteLink;
      return res.status(200).json(calendar);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching calendar" });
    }
  }

  async update(req, res) {
    const result = updateCalendarDTO.safeParse({
      ...req.body,
      id: req.params.id,
    });
    if (!result.success)
      return res.status(400).json({ error: formatZodErorr(result.error) });

    const data = result.data;

    if (data.source) {
      await this.calendarService.updateCalendarOvverrides(
        req.user.id,
        data.id,
        data.source,
        data
      );
      return res.status(200).json({
        _id: data.id,
        ...data,
      });
    }

    const user = req.user;

    const userRights = await this.calendarService.getUserRights(
      req.params.id,
      user._id
    );
    if (userRights !== "organizer" && userRights !== "editor") {
      return res.status(403).json({
        error: "Forbidden: Only organizers and editors can update the calendar",
      });
    }

    try {
      const updatedCalendar = await this.calendarService.updateCalendar(data);
      return res.status(200).json(updatedCalendar);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error updating calendar" });
    }
  }

  async delete(req, res) {
    const calendarId = req.params.id;
    const user = req.user;

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        user._id
      );

      if (calendar.defaultCalendar) {
        return res
          .status(403)
          .json({ error: "Cannot delete default calendar" });
      }

      const calendarUser = await this.calendarService.findCalendarUser(
        calendarId,
        user._id
      );
      if (!calendarUser || calendarUser.role !== "organizer") {
        return res.status(403).json({
          error: "Forbidden: Only organizers can delete the calendar",
        });
      }

      await this.calendarService.deleteCalendar(calendarId);
      return res.status(200).json({ message: "Calendar deleted successfully" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error deleting calendar" });
    }
  }

  async leaveCalendar(req, res) {
    const calendarId = req.params.id;
    const userId = req.user._id;

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        userId
      );

      if (String(calendar.authorId) === String(userId)) {
        return res
          .status(403)
          .json({ error: "Owner cannot leave calendar, use delete instead" });
      }

      // Check if user is an organizer
      const userCalendarRole = await CalendarUser.findOne({
        calendarId,
        userId,
      });

      if (userCalendarRole && userCalendarRole.role === "organizer") {
        // Count how many organizers exist for this calendar
        const organizerCount = await CalendarUser.countDocuments({
          calendarId,
          role: "organizer",
        });

        if (organizerCount <= 1) {
          return res.status(403).json({
            error:
              "Cannot leave calendar as the last organizer. Transfer organizer role to another member first.",
          });
        }
      }

      await this.calendarService.removeUserFromCalendar({
        calendar,
        userId,
      });

      return res.status(200).json({ message: "Left calendar successfully" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error leaving calendar" });
    }
  }

  async getInvitedCalendar(req, res) {
    const encryptedId = req.params.id;
    const calendarId = Cipher.decrypt(encryptedId);

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        req.user._id
      );
      return res.status(200).json(calendar);
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error fetching invited calendar" });
    }
  }

  async acceptInvitation(req, res) {
    const encryptedId = req.params.id;
    const calendarId = Cipher.decrypt(encryptedId);

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        req.user._id
      );

      if (calendar.workspace) {
        const existingLinkedCalendar =
          await this.calendarService.calendarModel.findOne({
            linkedTo: calendarId,
            authorId: req.user._id,
          });
        if (existingLinkedCalendar) {
          return res.status(200).json({ message: "Already a member" });
        }

        await this.calendarService.createCalendar({
          title: `My ${calendar.title}`,
          description: `Personal calendar linked to ${calendar.title}`,
          authorId: req.user._id,
          linkedTo: calendarId,
        });
      } else {
        const calendarUser = await this.calendarService.findCalendarUser(
          calendarId,
          req.user._id
        );
        if (calendarUser) {
          return res.status(200).json({ message: "Already a member" });
        }

        const CalendarUser = (await import("../models/CalendarUser.js"))
          .default;
        const newCalendarUser = new CalendarUser({
          userId: req.user._id,
          calendarId,
          role: "organizer",
        });
        await newCalendarUser.save();
      }

      return res.status(201).json({ message: "Invitation accepted" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error accepting invitation" });
    }
  }

  async removeUserFromCalendar(req, res) {
    const { id: calendarId, userId } = req.params;

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        req.user._id
      );

      if (calendar.authorId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: "Only owner can remove users" });
      }

      await this.calendarService.removeUserFromCalendar({
        calendar,
        userId,
      });

      return res.status(200).json({ message: "User removed successfully" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res
        .status(500)
        .json({ error: "Error removing user from calendar" });
    }
  }

  async removeWorkspaceMember(req, res) {
    const { id: calendarId, userId } = req.params;

    try {
      const calendar = await this.calendarService.getCalendarById(
        calendarId,
        req.user._id
      );

      if (calendar.authorId.toString() !== req.user._id.toString()) {
        return res
          .status(403)
          .json({ error: "Only owner can remove workspace members" });
      }

      if (!calendar.workspace) {
        return res
          .status(400)
          .json({ error: "This calendar is not a workspace" });
      }

      await this.calendarService.removeWorkspaceMember({
        workspaceCalendarId: calendarId,
        userId,
      });

      return res
        .status(200)
        .json({ message: "Workspace member removed successfully" });
    } catch (error) {
      if (error instanceof ApplicationError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error(error);
      return res.status(500).json({ error: "Error removing workspace member" });
    }
  }

  async getHolidayCalendars(req, res) {
    try {
      const calendars = await holidayService.getAllHolidayCalendars();
      return res.status(200).json({ calendars });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Error getting holiday calendars" });
    }
  }

  async subscribeToHoliday(req, res) {
    const { countryCode } = req.body;
    if (!countryCode) {
      return res.status(400).json({ error: "Country code is required" });
    }
    try {
      const calendar = await holidayService.subscribeUserToHolidayCalendar(
        req.userId,
        countryCode
      );
      return res.status(200).json({ calendar });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Error subscribing to holiday calendar" });
    }
  }
}
