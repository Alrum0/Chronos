import bcrypt from "bcryptjs";
import ApplicationError from "./ApplicationError.js";
import fs from "fs";

export default class UserService {
  constructor(userModel) {
    this.userModel = userModel;
  }

  async createUser(userData) {
    const hashedPassword = bcrypt.hashSync(userData.password, 10);
    const newUser = new this.userModel({
      login: userData.login,
      fullName: userData.fullName,
      email: userData.email,
      password: hashedPassword,
      country: userData.country || null,
      timezone: userData.timezone || "UTC",
    });
    await newUser.save();
    return newUser;
  }

  async updateUser(updateData) {
    const user = await this.userModel.findById(updateData.id);
    if (!user) throw new ApplicationError("User not found");

    if (
      updateData.photoUrl &&
      user.photoUrl &&
      updateData.photoUrl !== user.photoUrl
    ) {
      try {
        const localPath = user.photoUrl.replace(
          "/api/static/",
          process.env.STATIC_FOLDER_PATH + "/"
        );
        fs.unlinkSync(localPath);
      } catch (err) {
        console.error("Failed to delete old profile photo:", err);
      }
    }

    Object.keys(updateData).forEach((key) => {
      if (key == "_id" || key == "id") return;
      user[key] = updateData[key];
    });

    return await user.save();
  }

  async getGoogleUserInfo(code) {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenResponse.json();

    const idToken = tokenData.id_token;

    const userInfoResponse = await fetch(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?id_token=${idToken}`
    );
    const userInfo = await userInfoResponse.json();
    userInfo.refreshToken = tokenData.refresh_token;
    userInfo.accessToken = tokenData.access_token;

    return userInfo;
  }
}
