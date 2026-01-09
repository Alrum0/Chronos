import { $authHost } from "./index";

async function getTasks(calendarId) {
  return await $authHost.get(`/tasks/`, {
    params: { calendarId, type: "task" },
  });
}
async function createTask(data) {
  return await $authHost.post("/tasks", data);
}
async function updateTask(data) {
  return await $authHost.put(`/tasks/${data._id}`, data);
}
async function deleteTask(id) {
  return await $authHost.delete(`/tasks/${id}`);
}

export { getTasks, createTask, updateTask, deleteTask };
