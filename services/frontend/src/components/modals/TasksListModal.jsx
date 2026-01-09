import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import MenuIcon from "../../assets/Icon/menu-icon-2.svg?react";
import { useState } from "react";
import { useDrag } from "@use-gesture/react";
import { useDispatch } from "react-redux";
import { updateTask as updateTaskRedux } from "../../store/features/tasksSlice";
import { updateTask } from "../../http/tasksApi";
import { isSuccessResponse } from "../../http";

export default function TasksListModal({ tasks, isOpen, onClose }) {
  const dispatch = useDispatch();
  const [modalPosition, setModalPosition] = useState({
    x: window.innerWidth / 3,
    y: window.innerHeight / 3,
  });

  const bindDrag = useDrag(
    ({ offset: [dx, dy], first }) => {
      if (first) {
        return;
      }
      setModalPosition({ x: dx, y: dy });
    },
    {
      from: () => [modalPosition.x, modalPosition.y],
    }
  );

  const handleToggleTask = async (task) => {
    try {
      const updatedTask = { ...task, completed: !task.completed };
      const response = await updateTask(updatedTask);

      if (isSuccessResponse(response)) {
        dispatch(updateTaskRedux(updatedTask));
      }
    } catch (error) {
      console.error("Failed to toggle task:", error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed z-50">
      <div
        className="bg-[#1e1f20] rounded-4xl max-h-[80vh] overflow-hidden flex flex-col"
        style={{
          position: "fixed",
          top: window.innerWidth >= 768 ? modalPosition.y : "50%",
          left: window.innerWidth >= 768 ? modalPosition.x : "50%",
          transform: window.innerWidth < 768 ? "translate(-50%, -50%)" : "none",
          width: window.innerWidth >= 768 ? "500px" : "calc(100vw - 2rem)",
          maxWidth: window.innerWidth >= 768 ? "none" : "28rem",
        }}
      >
        <div
          {...bindDrag()}
          className="w-full flex justify-between items-center hover:cursor-move hover:bg-[#343537] rounded-t-4xl pt-3 pb-1 px-4"
        >
          <MenuIcon className="w-6 h-6 text-(--color-text-primary)" />
          <PlusIcon
            className="w-6 h-6 rotate-45 text-(--color-text-primary) cursor-pointer"
            onClick={onClose}
          />
        </div>

        <div className="p-4 pt-2 overflow-y-auto flex-1">
          <h3 className="text-white text-xl font-medium mb-4 ml-8">Tasks</h3>

          <div className="space-y-2">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="bg-[#282a2c] rounded-lg p-3 hover:bg-[#3a3c3e] transition-colors"
              >
                <div className="flex items-start gap-3">
                  <label className="relative flex items-center cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggleTask(task)}
                      className="sr-only peer"
                    />
                    <div className="w-5 h-5 border-2 border-[#a8c7fa] rounded flex items-center justify-center bg-transparent peer-checked:bg-[#a8c7fa] transition-all">
                      {task.completed && (
                        <svg
                          className="w-3 h-3 text-[#1e1f20]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          strokeWidth="3"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                  </label>

                  <div className="flex-1">
                    <div
                      className={`text-white font-medium ${
                        task.completed ? "line-through text-gray-400" : ""
                      }`}
                    >
                      {task.title || "No title"}
                    </div>
                    {task.description && (
                      <div className="text-sm text-gray-400 mt-1">
                        {task.description}
                      </div>
                    )}
                    {task.startDate && (
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(task.startDate).toLocaleTimeString(
                          "default",
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
