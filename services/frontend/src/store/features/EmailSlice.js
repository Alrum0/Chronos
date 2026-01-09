import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  value: localStorage.getItem("loginEmail") || "",
};

const emailSlice = createSlice({
  name: "email",
  initialState,
  reducers: {
    setEmail: (state, action) => {
      state.value = action.payload;
      localStorage.setItem("loginEmail", action.payload);
    },
    clearEmail: (state) => {
      state.value = "";
      localStorage.removeItem("loginEmail");
    },
  },
});

export const { setEmail, clearEmail } = emailSlice.actions;
export default emailSlice.reducer;
