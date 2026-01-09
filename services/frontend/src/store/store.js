import { configureStore } from "@reduxjs/toolkit";

import taskModalReducer from "./features/taskModalSlice";
import todayReducer from "./features/todaySlice";
import calendarReducer from "./features/calendarSlice";
import emailReducer from "./features/EmailSlice";
import calendarsReducer from "./features/calendarsSlice";
import userReducer from "./features/userSlice";
import tasksReducer from "./features/tasksSlice";
import registerReducer from "./features/registerSlice";
import peopleEventsReducer from "./features/peopleEventsSlice";

export const store = configureStore({
  reducer: {
    CreateTaskModal: taskModalReducer,
    today: todayReducer,
    calendar: calendarReducer,
    email: emailReducer,
    calendars: calendarsReducer,
    user: userReducer,
    tasks: tasksReducer,
    register: registerReducer,
    peopleEvents: peopleEventsReducer,
  },
});
