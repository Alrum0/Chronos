import dotenv from "dotenv";
import createApp from "./config/app.js";
import Sockets from "./notifications/setupWebSockets.js";
import { createServer } from "http";
import { connectDB } from "./config/db.js";
import Scheduler from "./notifications/scheduler.js";

dotenv.config();
connectDB();
await Scheduler.setupScheduler();
const app = createApp();
const server = createServer(app);
Sockets.setupWebSockets(server);

const PORT = process.env.PORT;
server.listen(PORT, () => {
  console.log(`Backend service is running on port ${PORT}`);
});
