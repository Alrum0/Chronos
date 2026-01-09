import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  todayDate: new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }),
  time: new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  }),
};

const todaySlice = createSlice({
  name: "today",
  initialState,
  reducers: {
    setTodayDate: (state, action) => {
      state.todayDate = action.payload;
    },
    setTime: (state, action) => {
      state.time = action.payload;
    },
  },
});

export const { setTodayDate, setTime } = todaySlice.actions;
export default todaySlice.reducer;
