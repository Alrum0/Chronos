import UserService from "../infrastructure/userService.js"; 
import User from "../models/User.js";
import CalendarService from "../infrastructure/calendarService.js";
import mongoose from "mongoose";

const userService = new UserService(User);
const calendarService = new CalendarService();

export async function registerAndConfirmUser(login){
        const user = await userService.createUser({login, password: "Password123!", fullName: "Test User", email:login+"@example.com"});
        await userService.updateUser({id:user._id, isConfirmed: true });
        return await User.findById(user._id);
    }
export async function createCalendar(calendarData){
    return await calendarService.createCalendar(calendarData);
}

export async function clearDb() {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany({});
    }       
}