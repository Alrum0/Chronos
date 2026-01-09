import { json } from "express";
import User from "../models/User.js";
import jsonwebtoken from "jsonwebtoken";

export default class AuthMiddleware {
  static async ensureAuthenticated(req, res, next) {
    const authHeader = req.headers.authorization || req.cookies.token;

    if (!authHeader)
      return res.status(401).json({ error: "No token provided" });

    const parts = authHeader.split(" ");

    if (parts.length !== 2)
      return res.status(401).json({ error: "Token error" });

    const [scheme, token] = parts;

    if (!/^Bearer$/i.test(scheme))
      return res.status(401).json({ error: "Token malformatted" });

    try {
      const data = jsonwebtoken.verify(token, process.env.JWT_SECRET);

      req.userId = data.userId;
      const user = await User.findById(req.userId).select(
        "+tokenVersion +googleRefreshToken +googleId"
      );
      if (user.tokenVersion !== (data.version || 0))
        return res.status(401).json({ error: "Token version mismatch" });

      delete user.tokenVersion;

      req.user = user;
      if (!user) return res.status(401).json({ error: "User not found" });
    } catch (err) {
      return res.status(401).json({ error: "Token invalid" });
    }

    return next();
  }

  static async optionalAuthenticate(req, res, next) {
    const authHeader = req.headers.authorization || req.cookies.token;

    if (!authHeader) {
      return next();
    }
    return this.ensureAuthenticated(req, res, next);
  }
}
