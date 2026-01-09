import { createSlice } from "@reduxjs/toolkit";

const loadStateFromSessionStorage = () => {
  try {
    const savedState = sessionStorage.getItem("registerState");
    if (savedState) {
      return JSON.parse(savedState);
    }
  } catch (error) {
    console.error("Failed to load register state from sessionStorage:", error);
  }
  return {
    email: "",
    fullName: "",
    login: "",
    country: null,
    timezone: null,
    password: "",
    confirmPassword: "",
  };
};

const initialState = loadStateFromSessionStorage();

const registerSlice = createSlice({
  name: "register",
  initialState,
  reducers: {
    setEmail(state, action) {
      state.email = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setFullName(state, action) {
      state.fullName = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setLogin(state, action) {
      state.login = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setCountry(state, action) {
      state.country = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setTimezone(state, action) {
      state.timezone = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setPassword(state, action) {
      state.password = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    setConfirmPassword(state, action) {
      state.confirmPassword = action.payload;
      sessionStorage.setItem("registerState", JSON.stringify(state));
    },
    clearRegisterState(state) {
      state.email = "";
      state.fullName = "";
      state.login = "";
      state.country = null;
      state.timezone = null;
      state.password = "";
      state.confirmPassword = "";
      sessionStorage.removeItem("registerState");
    },
  },
});

export const {
  setEmail,
  setFullName,
  setLogin,
  setCountry,
  setTimezone,
  setPassword,
  setConfirmPassword,
  clearRegisterState,
} = registerSlice.actions;
export default registerSlice.reducer;
