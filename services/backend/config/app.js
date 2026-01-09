import express from "express";
import cookieParser from "cookie-parser";
import { errorHandler } from "../middleware/errorHandler.js";
import cors from "cors";
import router from "../routes/index.js";

export default function createApp(server) {
  const app = express(server);

  const corsOptions = {
    origin: process.env.ORIGIN,
    credentials: true,
  };

  app.use(cors(corsOptions));
  app.use(express.json());
  app.use(cookieParser());
  const staticPath = process.env.STATIC_FOLDER_PATH || "static";
  app.use(`/api/static`, express.static(staticPath));

  app.use("/api", router);

  app.get("/", (req, res) => {
    res.send("Hello from the backend service!");
  });

  app.use(errorHandler);
  return app;
}
