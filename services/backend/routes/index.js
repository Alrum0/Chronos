import express from "express";

const router = express.Router();

router.use("/user", (await import("./user.routes.js")).default);
router.use("/calendar", (await import("./calendar.routes.js")).default);
router.use("/event", (await import("./event.routes.js")).default);
router.use("/tasks", (await import("./tasks.routes.js")).default);

export default router;
