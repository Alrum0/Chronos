import { createSlice } from "@reduxjs/toolkit";

const tasksSlice = createSlice({
  name: "tasks",
  initialState: [],
  reducers: {
    addTask: (state, action) => {
      const exists = state.find((task) => task._id === action.payload._id);
      if (!exists) {
        state.push(action.payload);
      }
    },
    setTasks: (state, action) => {
      return action.payload;
    },
    updateTask: (state, action) => {
      const index = state.findIndex((task) => task._id === action.payload._id);
      if (index !== -1) {
        state[index] = { ...state[index], ...action.payload };
      }
    },
    deleteTask: (state, action) => {
      return state.filter((task) => task._id !== action.payload);
    },
    clearTaskData: (state) => {
      return [];
    },
  },
});

export const { addTask, setTasks, updateTask, deleteTask, clearTaskData } =
  tasksSlice.actions;
export default tasksSlice.reducer;
