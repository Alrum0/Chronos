import { useRef, useEffect } from "react";
import MenuIcon2 from "../assets/Icon/menu-icon-2.svg?react";
import CalendarIcon from "../assets/Icon/calendar-icon.svg?react";
import MoreHorizontalIcon from "../assets/Icon/more-horizontal-icon.svg?react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../assets/css/datepicketOverrides.css";
import "@szhsin/react-menu/dist/index.css";
import "../assets/css/contextMenuOverrides.css";
import { isEqualDatesByDate, isIsoStringDate } from "../utils/dateUtils";
import { Menu, MenuItem, MenuButton, SubMenu } from "@szhsin/react-menu";

export default function TaskItem({
  task,
  isEditing,
  title,
  description,
  startDate,
  onTitleChange,
  onDescriptionChange,
  onDateChange,
  onSave,
  onClick,
  onToggleComplete,
  onMenuClick,
  autoFocus = false,
  handleLaunchTaskEdit,
  handleDeleteTask,
}) {
  const textareaRef = useRef(null);
  const formRef = useRef(null);
  let dateClassification;
  if (isIsoStringDate(startDate)) {
    startDate = new Date(startDate);
  }
  switch (true) {
    case startDate === "Today" || isEqualDatesByDate(startDate, new Date()):
      dateClassification = "today";
      break;
    case startDate === "Tomorrow" ||
      isEqualDatesByDate(startDate, new Date(Date.now() + 86400000)):
      dateClassification = "tomorrow";
      break;
    case startDate instanceof Date &&
      !isEqualDatesByDate(startDate, new Date()) &&
      !isEqualDatesByDate(startDate, new Date(Date.now() + 86400000)):
      dateClassification = "specific";
      break;
    default:
      dateClassification = "none";
  }
  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        formRef.current &&
        !formRef.current.contains(event.target) &&
        isEditing
      ) {
        onSave();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isEditing, onSave]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      handleInput();
    }
  }, [description, isEditing]);

  if (isEditing) {
    return (
      <div ref={formRef} className="mt-2 bg-[#1e1f20] p-2 pl-4">
        <div className="flex gap-5 items-center">
          <button
            className="border-2 border-(--color-text-primary) h-4 w-4 rounded-full flex items-center justify-center hover:bg-[#383a39] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete?.();
            }}
          >
            {task?.completed && (
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            className="placeholder:text-(--color-text-primary) placeholder:text-[14px] bg-transparent outline-none text-white text-[14px] w-full"
            placeholder="Name"
            autoFocus={autoFocus}
          />
        </div>
        <div className="relative min-h-6 ml-7">
          <textarea
            name="description"
            rows={1}
            ref={textareaRef}
            value={description}
            onInput={(e) => {
              onDescriptionChange(e.currentTarget.value);
              handleInput();
            }}
            className="h-6 w-full ml-1 resize-none outline-none bg-transparent 
             placeholder:text-(--color-text-primary) text-white text-[14px]"
            placeholder=""
          />

          {description.length === 0 && (
            <div className="absolute left-1 top-1/2 -translate-y-1/2 flex gap-2 items-center pointer-events-none">
              <MenuIcon2 className="w-5 h-5 text-(--color-text-primary)" />
              <span className="text-(--color-text-primary) text-sm">
                Additional information
              </span>
            </div>
          )}
        </div>
        <div className="flex justify-between mt-1 text-[12px] text-(--color-text-primary) ml-8">
          <div className="flex gap-1">
            <button
              className={`px-3 py-0.5 bg-[#131314] border border-[#373939] rounded-2xl ${
                dateClassification === "today" ? "bg-[#373939]" : ""
              }`}
              onClick={() => onDateChange("Today")}
            >
              Today
            </button>
            <button
              className={`px-3 py-0.5 bg-[#131314] border border-[#373939] rounded-2xl ${
                dateClassification === "tomorrow" ? "bg-[#373939]" : ""
              }`}
              onClick={() => onDateChange("Tomorrow")}
            >
              Tomorrow
            </button>
            <label
              htmlFor="date"
              className={`px-3 py-0.5 bg-[#131314] border border-[#373939] flex items-center rounded-2xl ${
                dateClassification === "specific" ? "bg-[#373939]" : ""
              }`}
            >
              <CalendarIcon />
            </label>
            <span
              className={`flex items-center ${
                dateClassification == "specific" ? "" : "hidden"
              } `}
            >
              {startDate instanceof Date
                ? startDate.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                : ""}
            </span>
            <DatePicker onChange={onDateChange} id="date" />
          </div>
          <button
            className="px-3 py-0.5 bg-[#131314] border border-[#373939] rounded-2xl hover:border-white transition-colors"
            onClick={onSave}
          >
            Save
          </button>
        </div>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div
      className="mt-2 p-2 pl-4 cursor-pointer group hover:bg-[#252628] transition-colors"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <div className="flex justify-between">
        <div className="flex gap-5 items-center">
          <button
            className="border-2 border-(--color-text-primary) h-4 w-4 rounded-full flex items-center justify-center hover:bg-[#383a39] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete?.();
            }}
          >
            {task.completed && (
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </button>
          <span
            className={`text-[14px] font-extralight ${
              task.completed
                ? "text-(--color-text-primary) line-through"
                : "text-white"
            }`}
          >
            {task.title}
            {startDate instanceof Date
              ? ` - ${startDate.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}`
              : ""}
          </span>
        </div>
        <div
          onClick={(e) => {
            e.stopPropagation();
            onMenuClick?.();
          }}
        >
          <Menu
            className={"text-white"}
            menuButton={
              <MenuButton>
                <MoreHorizontalIcon className="w-5 h-5 text-(--color-text-primary) rotate-90 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              </MenuButton>
            }
          >
            <MenuItem onClick={() => handleLaunchTaskEdit(task)}>Edit</MenuItem>
            <MenuItem
              className={"text-red-500!"}
              onClick={() => handleDeleteTask(task._id)}
            >
              Delete
            </MenuItem>
          </Menu>
        </div>
      </div>
      {task.description && (
        <div className="ml-9 -mt-1">
          <span className="text-(--color-text-primary) text-[13px] font-extralight">
            {task.description}
          </span>
        </div>
      )}
    </div>
  );
}
