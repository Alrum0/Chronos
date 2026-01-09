import express from "express";
import CalendarController from "../controllers/calendarController.js";
import AuthMiddleware from "../middleware/authMiddleware.js";

import Calendar from "../models/Calendar.js";
import CalendarUser from "../models/CalendarUser.js";

const router = express.Router();
const calendarService = new (
  await import("../infrastructure/calendarService.js")
).default(Calendar, CalendarUser);

const googleService = new (
  await import("../infrastructure/googleService.js")
).getGoogleServiceInstance();

const calendarController = new CalendarController(
  calendarService,
  googleService
);

router.post("/", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.create(req, res)
);

router.get("/", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.getAll(req, res)
);
router.get("/integrated", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.getIntegrated(req, res)
);
router.get("/holidays", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.getHolidayCalendars(req, res)
);
router.post(
  "/holidays/subscribe",
  AuthMiddleware.ensureAuthenticated,
  (req, res) => calendarController.subscribeToHoliday(req, res)
);
router.get("/invite/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.getInvitedCalendar(req, res)
);
router.post(
  "/invite/accept/:id",
  AuthMiddleware.ensureAuthenticated,
  (req, res) => calendarController.acceptInvitation(req, res)
);
router.get("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.getById(req, res)
);
router.put("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.update(req, res)
);
router.post("/:id/leave", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.leaveCalendar(req, res)
);
router.delete(
  "/:id/user/:userId",
  AuthMiddleware.ensureAuthenticated,
  (req, res) => calendarController.removeUserFromCalendar(req, res)
);
router.delete(
  "/:id/workspace-member/:userId",
  AuthMiddleware.ensureAuthenticated,
  (req, res) => calendarController.removeWorkspaceMember(req, res)
);
router.delete("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  calendarController.delete(req, res)
);

export default router;
