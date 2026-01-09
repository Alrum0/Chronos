import { Server } from "socket.io";
import cookie from "cookie";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

class Sockets {
  setupWebSockets(server) {
    if (this.io) return this.io;

    this.io = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true,
      },
      allowEIO3: true,
    });

    this.io.userSockets = {};
    this.io.on("connection", async (socket) => {
      try {
        let token =
          socket.handshake.auth?.token ||
          socket.handshake.headers.authorization ||
          (socket.handshake.headers.cookie &&
            cookie.parse(socket.handshake.headers.cookie)?.token);

        if (!token) throw new Error("No token provided");

        token = token.replace("Bearer ", "");

        const data = jwt.verify(token, process.env.JWT_SECRET);
        const odp = data.userId.toString();
        socket.userId = odp;
        socket.user = await User.findById(data.userId);

        this.io.userSockets[odp] = this.io.userSockets[odp] || [];
        this.io.userSockets[odp].push(socket);

        socket.on("disconnect", () => {
          if (odp && this.io.userSockets[odp]) {
            this.io.userSockets[odp] = this.io.userSockets[odp].filter(
              (s) => s.id !== socket.id
            );
          }
        });
      } catch (error) {
        socket.emit("conn", { message: "invalid token" });
        socket.disconnect(true);
      }
    });

    return this.io;
  }

  emitToUser(userId, event, data) {
    const userIdStr = userId.toString();
    const sockets = this.io?.userSockets?.[userIdStr] || [];

    sockets.forEach((socket) => {
      socket.emit(event, data);
    });
  }
}
export default new Sockets();
