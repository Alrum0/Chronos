import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isOpen: false,
};

export const ModalSlice = createSlice({
  name: "modal",
  initialState,
  reducers: {
    openTaskModal: (state) => {
      state.isOpen = true;
    },
    closeTaskModal: (state) => {
      state.isOpen = false;
    },
  },
});

export default ModalSlice.reducer;
export const { openTaskModal, closeTaskModal } = ModalSlice.actions;
