import express from "express";

const router = express.Router();

import UserController from "../controllers/userController.js";
import AuthMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

import User from "../models/User.js";
import Calendar from "../models/Calendar.js";
import CalendarUser from "../models/CalendarUser.js";

const calendarService = new (
  await import("../infrastructure/calendarService.js")
).default(Calendar, CalendarUser);

const userService = new (
  await import("../infrastructure/userService.js")
).default(User);

const googleService = new (
  await import("../infrastructure/googleService.js")
).getGoogleServiceInstance();

const controller = new UserController(
  userService,
  calendarService,
  googleService
);

router.get("/search", async (req, res) => {
  await controller.searchUsers(req, res);
});
router.get(
  "/search/participants",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => {
    await controller.searchEventParticipants(req, res);
  }
);
router.get("/confirm", async (req, res) => {
  await controller.confirmAccount(req, res);
});
router.get("/:id", async (req, res) => {
  await controller.getUserById(req, res);
});
router.post("/register", async (req, res) => {
  await controller.register(req, res);
});
router.post("/login", async (req, res) => {
  await controller.login(req, res);
});
router.post("/reset-password", async (req, res) => {
  await controller.requestResetPassword(req, res);
});
router.post("/reset-password/confirm", async (req, res) => {
  await controller.resetPassword(req, res);
});
router.post("/renew-token", async (req, res) => {
  await controller.renewToken(req, res);
});
router.post("/me", AuthMiddleware.ensureAuthenticated, async (req, res) => {
  await controller.me(req, res);
});
router.put(
  "/me",
  AuthMiddleware.ensureAuthenticated,
  upload.single("photo"),
  async (req, res) => {
    await controller.updateUser(req, res);
  }
);

router.post(
  "/google-sync/toggle",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => {
    await controller.toggleGoogleSync(req, res);
  }
);

router.post(
  "/google-sync",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => {
    await controller.setGoogleSync(req, res);
  }
);

router.get(
  "/google-sync",
  AuthMiddleware.ensureAuthenticated,
  async (req, res) => {
    await controller.getGoogleSyncStatus(req, res);
  }
);

router.get("/oauth/google", async (req, res) => {
  await controller.oauthGoogleLogin(req, res);
});

export default router;
