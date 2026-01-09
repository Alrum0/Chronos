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
  notificationsService
);

router.post("/", AuthMiddleware.ensureAuthenticated, (req, res) =>
  eventController.createTask(req, res)
);

router.get("/", AuthMiddleware.ensureAuthenticated, (req, res) =>
  eventController.listTasks(req, res)
);

router.get("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  eventController.listTasks(req, res)
);

router.put("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  eventController.updateTask(req, res)
);

router.delete("/:id", AuthMiddleware.ensureAuthenticated, (req, res) =>
  eventController.deleteTask(req, res)
);

export default router;
