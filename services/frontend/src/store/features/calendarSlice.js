import { createSlice } from "@reduxjs/toolkit";

const today = new Date();

const formatYM = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const formatYMD = (date) => date.toISOString().split("T")[0];

const initialState = {
  visibleMonth: formatYM(today),
  selectedDate: formatYMD(today),
  currentDate: formatYMD(today),
  visibleSpan: "week",
};

const calendarSlice = createSlice({
  name: "calendar",
  initialState,
  reducers: {
    nextMonth(state) {
      const [year, month] = state.visibleMonth.split("-").map(Number);
      const newDate = new Date(year, month);
      state.visibleMonth = formatYM(newDate);
    },

    prevMonth(state) {
      const [year, month] = state.visibleMonth.split("-").map(Number);
      const newDate = new Date(year, month - 2);
      state.visibleMonth = formatYM(newDate);
    },

    selectDate(state, action) {
      state.selectedDate = action.payload;
      const date = new Date(action.payload);
      state.visibleMonth = formatYM(date);
    },

    setVisibleSpan(state, action) {
      state.visibleSpan = action.payload;
    },

    nextDate(state) {
      let increment = 1;
      switch (state.visibleSpan) {
        case "day":
          increment = 1;
          break;
        case "week":
          increment = 7;
          break;
        case "month": {
          const date = new Date(state.selectedDate);
          date.setMonth(date.getMonth() + 1);
          state.selectedDate = formatYMD(date);
          state.visibleMonth = formatYM(date);
          return;
        }
        case "year": {
          const date = new Date(state.selectedDate);
          date.setFullYear(date.getFullYear() + 1);
          state.selectedDate = formatYMD(date);
          state.visibleMonth = formatYM(date);
          return;
        }
        default:
          increment = 1;
      }
      const date = new Date(state.selectedDate);
      date.setDate(date.getDate() + increment);
      state.selectedDate = formatYMD(date);
      state.visibleMonth = formatYM(date);
    },

    prevDate(state) {
      let decrement = 1;
      switch (state.visibleSpan) {
        case "day":
          decrement = 1;
          break;
        case "week":
          decrement = 7;
          break;
        case "month": {
          const date = new Date(state.selectedDate);
          date.setMonth(date.getMonth() - 1);
          state.selectedDate = formatYMD(date);
          state.visibleMonth = formatYM(date);
          return;
        }
        case "year": {
          const date = new Date(state.selectedDate);
          date.setFullYear(date.getFullYear() - 1);
          state.selectedDate = formatYMD(date);
          state.visibleMonth = formatYM(date);
          return;
        }
        default:
          decrement = 1;
      }

      const date = new Date(state.selectedDate);
      date.setDate(date.getDate() - decrement);
      state.selectedDate = formatYMD(date);
      state.visibleMonth = formatYM(date);
    },

    resetToToday(state) {
      const today = new Date();
      state.currentDate = formatYMD(today);
      state.selectedDate = formatYMD(today);
      state.visibleMonth = formatYM(today);
    },
  },
});

export const {
  nextMonth,
  prevMonth,
  selectDate,
  setVisibleSpan,
  nextDate,
  prevDate,
  resetToToday,
} = calendarSlice.actions;

export default calendarSlice.reducer;
