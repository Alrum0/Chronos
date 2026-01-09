import express from "express";
import EventController from "../controllers/eventController.js";
import AuthMiddleware from "../middleware/authMiddleware.js";
import { getGoogleServiceInstance as getGoogleService } from "../infrastructure/googleService.js";

const router = express.Router();
const googleService = getGoogleService();
const eventService = new (
  await import("../infrastructure/eventService.js")
).default(googleService);

const calendarService = new (
  await import("../infrastructure/calendarService.js")
).default();

const emailService = new (
  await import("../infrastructure/emailService.js")
).default();

const notificationsService = new (
  await import("../notifications/notificationsService.js")
).default(emailService);

const eventController = new EventController(
  eventService,
  calendarService,
  notificationsService,
  googleService
);

router.post(
  "/",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.create(req, res)
);

router.get(
  "/",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.list(req, res)
);

router.get(
  "/user/:userId",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.getUserVisibleEvents(req, res)
);

router.get(
  "/:id",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.get(req, res)
);
router.get(
  "/invite/:id",
  async (req, res) => await eventController.publicGet(req, res)
);
router.post(
  "/invite/accept/:id",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.acceptInvitation(req, res)
);

router.put(
  "/:id",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.update(req, res)
);

router.post(
  "/:id/attendance",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.setAttendance(req, res)
);

router.delete(
  "/:id",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.delete(req, res)
);

router.post(
  "/:id/leave",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => await eventController.leave(req, res)
);

export default router;
