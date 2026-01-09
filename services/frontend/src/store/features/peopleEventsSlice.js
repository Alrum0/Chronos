import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getUserVisibleEvents } from "../../http/eventApi";

export const fetchPeopleEvents = createAsyncThunk(
  "peopleEvents/fetch",
  async ({ users, startDate, endDate }, { rejectWithValue }) => {
    try {
      const allEvents = await Promise.all(
        users.map(async (user) => {
          const response = await getUserVisibleEvents(
            user._id,
            startDate,
            endDate
          );

          const events = response.data.events || [];
          return events.map((event) => ({
            ...event,
            ownerName: user.fullName || user.email,
            ownerEmail: user.email,
            ownerId: user._id,
          }));
        })
      );

      const flatEvents = allEvents.flat();
      const uniqueEvents = flatEvents.filter(
        (event, index, self) =>
          index === self.findIndex((e) => e._id === event._id)
      );

      return uniqueEvents;
    } catch (error) {
      console.error("[fetchPeopleEvents] Error:", error);
      return rejectWithValue(
        error.response?.data || "Failed to fetch user events"
      );
    }
  }
);

const initialState = {
  selectedUsers: [],
  events: [],
  isLoading: false,
  error: null,
};

const peopleEventsSlice = createSlice({
  name: "peopleEvents",
  initialState,
  reducers: {
    setSelectedUsers(state, action) {
      state.selectedUsers = action.payload;
    },
    addSelectedUser(state, action) {
      if (!state.selectedUsers.some((u) => u._id === action.payload._id)) {
        state.selectedUsers.push(action.payload);
      }
    },
    removeSelectedUser(state, action) {
      state.selectedUsers = state.selectedUsers.filter(
        (u) => u._id !== action.payload
      );

      state.events = state.events.filter((e) => e.ownerId !== action.payload);
    },
    clearSelectedUsers(state) {
      state.selectedUsers = [];
      state.events = [];
    },
    clearPeopleEvents(state) {
      state.events = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPeopleEvents.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPeopleEvents.fulfilled, (state, action) => {
        state.events = action.payload;
        state.isLoading = false;
      })
      .addCase(fetchPeopleEvents.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setSelectedUsers,
  addSelectedUser,
  removeSelectedUser,
  clearSelectedUsers,
  clearPeopleEvents,
} = peopleEventsSlice.actions;
export default peopleEventsSlice.reducer;
