import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getCalendars,
  createCalendar as createCalendarAPI,
  deleteCalendar as deleteCalendarAPI,
  updateCalendar as updateCalendarAPI,
} from "../../http/calendarApi";

export const fetchIntegratedCalendars = createAsyncThunk(
  "calendars/fetchIntegratedCalendars",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await getCalendars({ integrated: true });
      return {
        integrated: response.data || [],
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to fetch integrated calendars"
      );
    }
  }
);

export const fetchCalendars = createAsyncThunk(
  "calendars/fetchCalendars",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await getCalendars();
      if (response.data) {
        const { participating, myCalendars } = response.data;

        const participatingCalendars = participating
          .filter((cu) => cu.calendarId)
          .map((cu) => cu.calendarId);

        const myCalendarsList = myCalendars || [];
        const otherCalendarsList = participatingCalendars;

        return {
          myCalendars: myCalendarsList,
          otherCalendars: otherCalendarsList,
        };
      }
      return { myCalendars: [], otherCalendars: [] };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to fetch calendars"
      );
    }
  }
);

export const createNewCalendar = createAsyncThunk(
  "calendars/createCalendar",
  async (
    { title, description, userId, workspace = false, isPublic = false },
    { rejectWithValue }
  ) => {
    try {
      const response = await createCalendarAPI(
        title,
        description,
        workspace,
        isPublic
      );
      return { calendar: response.data, userId };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to create calendar"
      );
    }
  }
);

export const removeCalendarAsync = createAsyncThunk(
  "calendars/deleteCalendar",
  async (calendarId, { rejectWithValue }) => {
    try {
      await deleteCalendarAPI(calendarId);
      return calendarId;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to delete calendar"
      );
    }
  }
);

export const updateCalendarAsync = createAsyncThunk(
  "calendars/updateCalendar",
  async ({ calendarId, updates, source }, { rejectWithValue }) => {
    try {
      const response = await updateCalendarAPI(calendarId, updates, source);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to update calendar"
      );
    }
  }
);

const initialState = {
  myCalendars: [],
  otherCalendars: [],
  integratedCalendars: [],
  isLoading: false,
  error: null,
};

const calendarsSlice = createSlice({
  name: "calendars",
  initialState,
  reducers: {
    toggleCalendar(state, action) {
      const { calendarId, type } = action.payload;
      const calendar = [
        ...state.myCalendars,
        ...state.integratedCalendars,
        ...state.otherCalendars,
      ].find((cal) => cal._id === calendarId);
      if (calendar) {
        calendar.enabled = !calendar.enabled;
      }
    },

    addCalendar(state, action) {
      const { calendar, type } = action.payload;
      if (type === "my") {
        state.myCalendars.push({
          ...calendar,
          id: Date.now().toString(),
          enabled: true,
        });
      } else {
        state.otherCalendars.push({
          ...calendar,
          id: Date.now().toString(),
          enabled: true,
        });
      }
    },

    removeCalendar(state, action) {
      const { calendarId, type } = action.payload;
      if (type === "my") {
        state.myCalendars = state.myCalendars.filter(
          (cal) => cal.id !== calendarId
        );
      } else {
        state.otherCalendars = state.otherCalendars.filter(
          (cal) => cal.id !== calendarId
        );
      }
    },

    updateCalendar(state, action) {
      const { calendarId, type, updates } = action.payload;
      const list = type === "my" ? state.myCalendars : state.otherCalendars;
      const calendar = list.find((cal) => cal.id === calendarId);
      if (calendar) {
        Object.assign(calendar, updates);
      }
    },

    setCalendars(state, action) {
      const { myCalendars, otherCalendars } = action.payload;
      state.myCalendars = myCalendars.map((cal) => ({
        ...cal,
        enabled: cal.enabled !== false,
      }));
      state.otherCalendars = otherCalendars.map((cal) => ({
        ...cal,
        enabled: cal.enabled !== false,
      }));
      state.isLoading = false;
    },

    clearIntegratedCalendars(state) {
      state.integratedCalendars = [];
    },

    setLoading(state, action) {
      state.isLoading = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(fetchCalendars.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCalendars.fulfilled, (state, action) => {
        const { myCalendars, otherCalendars } = action.payload;
        state.myCalendars = myCalendars.map((cal) => ({
          ...cal,
          enabled: cal.enabled !== false,
        }));
        state.otherCalendars = otherCalendars.map((cal) => ({
          ...cal,
          enabled: cal.enabled !== false,
        }));
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchCalendars.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchIntegratedCalendars.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchIntegratedCalendars.fulfilled, (state, action) => {
        state.integratedCalendars = action.payload.integrated.map((cal) => ({
          ...cal,
          enabled: cal.enabled !== false,
        }));
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchIntegratedCalendars.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createNewCalendar.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createNewCalendar.fulfilled, (state, action) => {
        const { calendar, userId } = action.payload;
        const newCalendar = {
          ...calendar,
          enabled: true,
        };

        if (String(calendar.authorId) === String(userId)) {
          state.myCalendars.push(newCalendar);
        } else {
          state.otherCalendars.push(newCalendar);
        }
        state.isLoading = false;
        state.error = null;
      })
      .addCase(createNewCalendar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(removeCalendarAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(removeCalendarAsync.fulfilled, (state, action) => {
        const calendarId = action.payload;
        state.myCalendars = state.myCalendars.filter(
          (cal) => cal._id !== calendarId && cal.id !== calendarId
        );
        state.otherCalendars = state.otherCalendars.filter(
          (cal) => cal._id !== calendarId && cal.id !== calendarId
        );
        state.isLoading = false;
        state.error = null;
      })
      .addCase(removeCalendarAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateCalendarAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateCalendarAsync.fulfilled, (state, action) => {
        const updatedCalendar = action.payload;
        const myIndex = state.myCalendars.findIndex(
          (cal) => cal._id === updatedCalendar._id
        );
        const otherIndex = state.otherCalendars.findIndex(
          (cal) => cal._id === updatedCalendar._id
        );
        const integratedIndex = state.integratedCalendars.findIndex(
          (cal) => cal._id === updatedCalendar._id
        );

        if (integratedIndex !== -1) {
          state.integratedCalendars[integratedIndex] = {
            ...state.integratedCalendars[integratedIndex],
            ...updatedCalendar,
          };
        }

        if (myIndex !== -1) {
          state.myCalendars[myIndex] = {
            ...state.myCalendars[myIndex],
            ...updatedCalendar,
          };
        } else if (otherIndex !== -1) {
          state.otherCalendars[otherIndex] = {
            ...state.otherCalendars[otherIndex],
            ...updatedCalendar,
          };
        }
        state.isLoading = false;
        state.error = null;
      })
      .addCase(updateCalendarAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  toggleCalendar,
  addCalendar,
  removeCalendar,
  updateCalendar,
  setCalendars,
  clearIntegratedCalendars,
  setLoading,
} = calendarsSlice.actions;

export const selectEnabledCalendars = (state) => {
  const myEnabled = state.calendars.myCalendars.filter((cal) => cal.enabled);
  const otherEnabled = state.calendars.otherCalendars.filter(
    (cal) => cal.enabled
  );
  return [...myEnabled, ...otherEnabled];
};

export const selectAllCalendars = (state) => {
  return [...state.calendars.myCalendars, ...state.calendars.otherCalendars];
};

export default calendarsSlice.reducer;
