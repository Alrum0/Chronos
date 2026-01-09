import { useRef, useEffect, useState } from "react";
import MoreHorizontalIcon from "../assets/Icon/more-horizontal-icon.svg?react";
import TasksIcon from "../assets/Icon/tasks-icon.png";
import CreateTaskModal from "../components/modals/TaskModal";
import TaskItem from "../components/TaskItem";
import Chevron from "../assets/Icon/chevron.svg?react";
import { useSelector } from "react-redux";
import { isSuccessResponse } from "../http/index";

import { useAppSelector } from "../hooks/reduxHooks";
import {
  addTask as addTaskLocally,
  updateTask as updateTaskLocally,
  clearTaskData as clearTaskDataLocally,
  deleteTask as deleteTaskLocally,
} from "../store/features/tasksSlice";
import { useDispatch } from "react-redux";
import { useNotification } from "../contexts/NotificationContext";
import { createTask, updateTask, getTasks, deleteTask } from "../http/tasksApi";
import { AxiosError } from "axios";

export default function TasksPage() {
  const containerRef = useRef(null);
  const dispatch = useDispatch();

  const { showNotification } = useNotification();

  const [isFocused, setIsFocused] = useState(false);
  const tasks = useSelector((state) => state.tasks);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState(null);
  const [formIsFullDay, setFormFullDay] = useState(true);

  const user = useSelector((state) => state.user);

  const onDateChange = (date) => {
    if (date === "Today") {
      setFormDate(new Date());
      setFormFullDay(true);
    } else if (date === "Tomorrow") {
      setFormDate(new Date(Date.now() + 86400000));
      setFormFullDay(true);
    } else if (date instanceof Date) {
      setFormDate(date);
      setFormFullDay(true);
    }
  };

  const isOpen = useAppSelector((state) => state.CreateTaskModal.isOpen);
  const fetchedTasks = useRef(false);
  useEffect(() => {
    if (!fetchedTasks.current && user?.defaultCalendar) {
      async function loadTasks() {
        fetchedTasks.current = true;
        const tasksResponse = await getTasks(user.defaultCalendar?._id);
        if (isSuccessResponse(tasksResponse) === false) {
          console.error("Failed to load tasks");
          return;
        }
        const tasksData = tasksResponse.data;
        dispatch(clearTaskDataLocally());
        tasksData.forEach((task) => {
          dispatch(
            addTaskLocally({
              _id: task._id,
              title: task.title,
              description: task.description,
              startDate: task.startDate
                ? new Date(task.startDate).toISOString()
                : null,
              completed: task.completed,
              fullDay: task.fullDay,
            })
          );
        });
      }
      loadTasks();
    }
  }, [user?.defaultCalendar]);

  const handleCreateTask = async () => {
    if (!formTitle.trim()) {
      setShowCreateForm(false);
      setFormTitle("");
      setFormDescription("");
      return;
    }

    const newTask = {
      title: formTitle,
      description: formDescription,
      startDate: formDate,
      calendarId: user.defaultCalendar._id,
      fullDay: formIsFullDay,
    };

    try {
      const newTaskResponse = await createTask(newTask);

      if (isSuccessResponse(newTaskResponse) === false) {
        if (newTaskResponse.data?.error)
          showNotification(newTaskResponse.data.error);
        else showNotification("Failed to create task");
        return;
      }
      dispatch(addTaskLocally(newTaskResponse.data));
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        showNotification(err.response.data.error);
      }

      return;
    }

    setFormTitle("");
    setFormDescription("");
    setShowCreateForm(false);
  };

  const handleUpdateTask = () => {
    if (!editingTaskId) return;

    if (!formTitle.trim()) {
      setEditingTaskId(null);
      setFormTitle("");
      setFormDescription("");
      return;
    }
    console.log(formDate);
    const updatedTaskResponse = updateTask({
      _id: editingTaskId,
      title: formTitle,
      description: formDescription,
      startDate: formDate,
      fullDay: formIsFullDay,
    });

    if (!updatedTaskResponse) {
      console.error("Failed to update task");
      return;
    }

    dispatch(
      updateTaskLocally({
        _id: editingTaskId,
        title: formTitle,
        description: formDescription,
        startDate: formDate,
        fullDay: formIsFullDay,
      })
    );

    setFormTitle("");
    setFormDescription("");
    setEditingTaskId(null);
  };

  const handleLaunchTaskEdit = (task) => {
    setEditingTaskId(task._id);
    setFormTitle(task.title);
    setFormDescription(task.description);
    setFormDate(task.startDate ? new Date(task.startDate) : null);
    setShowCreateForm(false);
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const deleteResponse = await deleteTask(taskId);
      if (isSuccessResponse(deleteResponse) === false) {
        if (deleteResponse.data?.error)
          showNotification(deleteResponse.data.error);
        else showNotification("Failed to delete task");
        return;
      }
      dispatch(deleteTaskLocally(taskId));
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        showNotification(err.response.data.error);
      } else {
        showNotification("Failed to delete task");
      }
      return;
    }
  };

  const handleToggleComplete = async (taskId) => {
    const task = tasks.find((t) => t._id === taskId);
    if (task) {
      try {
        await updateTask({ _id: taskId, completed: !task.completed });
        dispatch(
          updateTaskLocally({ _id: taskId, completed: !task.completed })
        );
      } catch (err) {
        if (err instanceof AxiosError && err.response) {
          showNotification(err.response.data.error);
        }
        return;
      }
    }
  };

  const handleTaskCompleted = () => {
    setShowCompletedTasks(!showCompletedTasks);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        tabIndex={0}
        onClick={() => setIsFocused(true)}
        className={`group w-180 bg-[#131314] rounded-3xl p-4 hover:shadow-xl transition-shadow duration-100 cursor-grab ${
          isFocused ? "border border-[#383a39]" : ""
        }`}
      >
        <div className="absolute top-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-[#444746] h-[3px] w-10 rounded-2xl transition-opacity duration-200" />
        <div className="flex justify-between">
          <h2 className="font-extralight pl-2">My tasks</h2>
          <MoreHorizontalIcon className="w-6 h-6 transform rotate-90 text-(--color-text-primary)" />
        </div>
        <div className="mt-4 w-full text-[#98b3e1] font-extralight">
          <button
            className="hover:bg-[#1f2126] w-full text-left p-2 rounded-2xl flex items-center gap-2"
            onClick={(e) => {
              e.stopPropagation();
              setShowCreateForm(true);
              setEditingTaskId(null);
            }}
          >
            <img src={TasksIcon} alt="task icon" />
            <span>Add a task</span>
          </button>
        </div>

        {/* Create Task Form */}
        {showCreateForm && (
          <TaskItem
            isEditing={true}
            title={formTitle}
            description={formDescription}
            startDate={formDate}
            onTitleChange={setFormTitle}
            onDescriptionChange={setFormDescription}
            onDateChange={onDateChange}
            onSave={handleCreateTask}
            handleLaunchTaskEdit={handleLaunchTaskEdit}
            handleDeleteTask={handleDeleteTask}
            autoFocus={true}
          />
        )}

        {/* Tasks List */}
        <div className="mt-4">
          {tasks
            .filter((t) => t.startDate && !t.completed)
            .map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                isEditing={editingTaskId === task._id}
                title={editingTaskId === task._id ? formTitle : task.title}
                description={
                  editingTaskId === task._id
                    ? formDescription
                    : task.description
                }
                startDate={
                  editingTaskId === task._id ? formDate : task.startDate
                }
                onTitleChange={setFormTitle}
                onDescriptionChange={setFormDescription}
                onDateChange={onDateChange}
                onSave={handleUpdateTask}
                onClick={() => handleLaunchTaskEdit(task)}
                handleLaunchTaskEdit={handleLaunchTaskEdit}
                handleDeleteTask={handleDeleteTask}
                onToggleComplete={() => handleToggleComplete(task._id)}
                onMenuClick={() => {}}
              />
            ))}

          {tasks
            .filter((t) => !t.startDate && !t.completed)
            .map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                isEditing={editingTaskId === task._id}
                title={editingTaskId === task._id ? formTitle : task.title}
                description={
                  editingTaskId === task._id
                    ? formDescription
                    : task.description
                }
                startDate={
                  editingTaskId === task._id ? formDate : task.startDate
                }
                onTitleChange={setFormTitle}
                onDescriptionChange={setFormDescription}
                onSave={handleUpdateTask}
                onClick={() => handleLaunchTaskEdit(task)}
                handleLaunchTaskEdit={handleLaunchTaskEdit}
                handleDeleteTask={handleDeleteTask}
                onToggleComplete={() => handleToggleComplete(task._id)}
                onDateChange={onDateChange}
                onMenuClick={() => {}}
              />
            ))}

          {tasks.filter((t) => t.completed).length > 0 && (
            <button
              className="mt-2 flex items-center"
              onClick={handleTaskCompleted}
            >
              <div className="relative flex items-center justify-center">
                <div className="h-6 w-6 rounded-full group-hover:bg-[#252628]" />
                <Chevron
                  className={`absolute w-4 h-4 text-(--color-text-primary) group transition-transform ${
                    showCompletedTasks ? "rotate-90" : ""
                  }`}
                />
              </div>

              <div className="ml-2 text-(--color-text-primary) text-sm font-extralight">
                {tasks.filter((t) => t.completed).length} Completed tasks
              </div>
            </button>
          )}

          {showCompletedTasks && (
            <div className="mt-2">
              {tasks
                .filter((t) => t.completed)
                .map((task) => (
                  <TaskItem
                    key={task._id}
                    task={task}
                    isEditing={editingTaskId === task._id}
                    title={editingTaskId === task._id ? formTitle : task.title}
                    description={
                      editingTaskId === task._id
                        ? formDescription
                        : task.description
                    }
                    onTitleChange={setFormTitle}
                    onDescriptionChange={setFormDescription}
                    onSave={handleUpdateTask}
                    onClick={() => handleLaunchTaskEdit(task)}
                    handleLaunchTaskEdit={handleLaunchTaskEdit}
                    handleDeleteTask={handleDeleteTask}
                    onToggleComplete={() => handleToggleComplete(task._id)}
                    onDateChange={onDateChange}
                    onMenuClick={() => {}}
                  />
                ))}
            </div>
          )}
        </div>
      </div>
      <CreateTaskModal isOpen={isOpen} />
    </>
  );
}
