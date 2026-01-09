import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { $authHost } from "../../http/index";

export const fetchUserData = createAsyncThunk(
  "user/fetchUserData",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No token found");
      }

      const response = await $authHost.post("/user/me", { token });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to fetch user data"
      );
    }
  }
);

export const updateUserData = createAsyncThunk(
  "user/updateUserData",
  async (userData, { rejectWithValue }) => {
    try {
      const response = await $authHost.put("/user/me", userData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to update user data"
      );
    }
  }
);

const initialState = {
  userId: null,
  email: null,
  login: null,
  fullName: null,
  photoUrl: null,
  defaultCalendar: null,
  country: null,
  timezone: null,
  googleCalendarSync: false,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action) {
      const {
        userId,
        email,
        login,
        fullName,
        photoUrl,
        defaultCalendar,
        country,
        timezone,
        googleCalendarSync,
      } = action.payload;
      state.userId = userId;
      state.email = email;
      state.login = login;
      state.fullName = fullName;
      state.photoUrl = photoUrl;
      state.defaultCalendar = defaultCalendar || null;
      state.country = country;
      state.timezone = timezone || "UTC";
      state.googleCalendarSync = googleCalendarSync ?? false;
      state.isAuthenticated = true;
    },

    clearUser(state) {
      state.userId = null;
      state.email = null;
      state.login = null;
      state.fullName = null;
      state.photoUrl = null;
      state.defaultCalendar = null;
      state.country = null;
      state.timezone = null;
      state.googleCalendarSync = false;
      state.isAuthenticated = false;
      state.error = null;
    },
    setGoogleCalendarSync(state, action) {
      state.googleCalendarSync = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserData.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserData.fulfilled, (state, action) => {
        const {
          _id,
          email,
          login,
          fullName,
          photoUrl,
          defaultCalendar,
          country,
          timezone,
          googleCalendarSync,
        } = action.payload;
        state.userId = _id;
        state.email = email;
        state.login = login;
        state.fullName = fullName;
        state.photoUrl = photoUrl;
        state.defaultCalendar = defaultCalendar || null;
        state.country = country;
        state.timezone = timezone || "UTC";
        state.googleCalendarSync = googleCalendarSync || false;
        state.isAuthenticated = true;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchUserData.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      .addCase(updateUserData.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateUserData.fulfilled, (state, action) => {
        const user = action.payload.user || action.payload;
        const {
          _id,
          email,
          login,
          fullName,
          photoUrl,
          defaultCalendar,
          country,
          timezone,
        } = user;
        state.userId = _id;
        state.email = email;
        state.login = login;
        state.fullName = fullName;
        state.photoUrl = photoUrl;
        state.defaultCalendar = defaultCalendar || null;
        state.country = country;
        state.timezone = timezone || "UTC";
        state.isLoading = false;
        state.error = null;
      })
      .addCase(updateUserData.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { setUser, clearUser, setGoogleCalendarSync } = userSlice.actions;

export default userSlice.reducer;
