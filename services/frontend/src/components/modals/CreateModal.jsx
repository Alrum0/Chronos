import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import MenuIcon from "../../assets/Icon/menu-icon-2.svg?react";
import ClockIcon from "../../assets/Icon/clock-icon.svg?react";
import UsersIcon from "../../assets/Icon/users-icon.svg?react";
import CalendarIcon from "../../assets/Icon/calendar-icon.svg?react";
import { useState, useEffect } from "react";
import { useDrag } from "@use-gesture/react";
import { useSelector } from "react-redux";
import { colors } from "../utils/colors";

export default function CreateModal({ isOpen, onClose, onSave }) {
  const [activeTab, setActiveTab] = useState("Event");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [defaultCalendar, setDefaultCalendar] = useState(null);
  const [isOpenCalendar, setIsOpenCalendar] = useState(false);
  const [isOpenCalendarDropdown, setIsOpenCalendarDropdown] = useState(false);
  const [isOpenColorPicker, setIsOpenColorPicker] = useState(false);
  const [selectedColor, setSelectedColor] = useState("#a8c7fa");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [modalPosition, setModalPosition] = useState({
    x: window.innerWidth / 3,
    y: window.innerHeight / 3,
  });

  const myCalendars = useSelector((state) => state.calendars.myCalendars);

  useEffect(() => {
    if (myCalendars.length > 0) {
      setDefaultCalendar(myCalendars[0]);
      const color = myCalendars[0]?.color || "#a8c7fa";
      setSelectedColor(color);
    }
  }, [myCalendars]);

  useEffect(() => {
    // Set default to today
    const now = new Date();
    setStartDate(now.toISOString().split("T")[0]);
    setStartTime(now.toTimeString().slice(0, 5));
    const endHour = new Date(now.getTime() + 60 * 60 * 1000);
    setEndTime(endHour.toTimeString().slice(0, 5));
  }, [isOpen]);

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

  const handleSave = () => {
    if (onSave) {
      const [hours, minutes] = startTime.split(":");
      const [endHours, endMinutes] = endTime.split(":");
      const startDateTime = new Date(startDate);
      startDateTime.setHours(parseInt(hours), parseInt(minutes));
      const endDateTime = new Date(startDate);
      endDateTime.setHours(parseInt(endHours), parseInt(endMinutes));

      onSave({
        title: eventTitle,
        description: eventDescription,
        calendarId: defaultCalendar?._id,
        color: selectedColor,
        type: activeTab,
        startDate: startDateTime,
        endDate: endDateTime,
      });
    }
    setEventTitle("");
    setEventDescription("");
    onClose();
  };

  if (!isOpen) return null;

  const isMobile = window.innerWidth < 768;

  return (
    <div
      className={`fixed z-50 ${
        isMobile ? "inset-0 flex items-center justify-center p-4" : ""
      }`}
      style={isMobile ? {} : { top: modalPosition.y, left: modalPosition.x }}
    >
      <div className="bg-[#1e1f20] w-full max-w-md md:w-125 md:max-w-none rounded-4xl">
        <div
          {...(isMobile ? {} : bindDrag())}
          className={`w-full flex justify-between items-center rounded-t-4xl pt-3 pb-1 px-4 ${
            isMobile ? "" : "hover:cursor-move hover:bg-[#343537]"
          }`}
        >
          <MenuIcon className="w-6 h-6 text-(--color-text-primary)" />
          <PlusIcon
            className="w-6 h-6 rotate-45 text-(--color-text-primary) cursor-pointer"
            onClick={onClose}
          />
        </div>
        <div className="p-4 pt-2">
          <div className="ml-8">
            <input
              type="text"
              className="w-full pb-1 border-b border-[#3b3d3c] text-[#c2c2c3] focus:outline-none focus:border-[#accbff] focus:border-b-2 bg-transparent placeholder:text-(--color-text-primary) text-2xl"
              placeholder={
                activeTab === "Event" ? "Enter event title" : "Enter task title"
              }
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
            />
          </div>

          {/* Tabs */}
          <div className="ml-8 mt-4 flex gap-2">
            <button
              className={`text-(--color-text-primary) px-4 py-2 rounded-lg transition-colors ${
                activeTab === "Event" ? "bg-[#184a77]" : "hover:bg-[#343537]"
              }`}
              onClick={() => setActiveTab("Event")}
            >
              Event
            </button>
            <button
              className={`text-(--color-text-primary) px-4 py-2 rounded-lg transition-colors ${
                activeTab === "Task" ? "bg-[#184a77]" : "hover:bg-[#343537]"
              }`}
              onClick={() => setActiveTab("Task")}
            >
              Task
            </button>
          </div>

          {/* Time fields */}
          <div className="mt-4 flex items-center text-(--color-text-primary) gap-3">
            <ClockIcon className="w-7 h-7 inline-block text-(--color-text-primary) mr-2" />
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex gap-2 items-center">
                <input
                  type="date"
                  className="flex-3 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <input
                  type="time"
                  className="flex-1 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <span>-</span>
                <input
                  type="time"
                  className="flex-1 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Guests field - only for Events */}
          {activeTab === "Event" && (
            <div className="mt-5 flex items-center text-(--color-text-primary) gap-3">
              <UsersIcon className="w-8 h-8 inline-block text-(--color-text-primary) -ml-1.5" />
              <input
                type="text"
                className="flex-1 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm"
                placeholder="Add guests"
              />
            </div>
          )}

          {/* Description */}
          <div className="mt-5 flex items-start text-(--color-text-primary) gap-3">
            <div className="w-8 h-8 flex items-center justify-center -ml-1.5">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </div>
            <textarea
              className="flex-1 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm resize-none"
              placeholder="Add description"
              rows={3}
              value={eventDescription}
              onChange={(e) => setEventDescription(e.target.value)}
            />
          </div>

          {/* Calendar selection */}
          <div className="mb-4 mt-5 flex items-center text-(--color-text-primary) gap-5">
            <CalendarIcon className="w-5 h-5 inline-block text-(--color-text-primary)" />
            {!isOpenCalendar ? (
              <button
                className="flex flex-col hover:bg-[#2b3031] px-2 py-1 rounded-lg w-full"
                onClick={() => setIsOpenCalendar(!isOpenCalendar)}
              >
                <div className="flex gap-2 items-center">
                  <span className="text-[#a1a2a3] font-extralight">
                    {defaultCalendar?.title}
                  </span>
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: selectedColor }}
                  />
                </div>
              </button>
            ) : (
              <div className="flex flex-col gap-2 w-full">
                <div className="flex gap-2 items-center">
                  <button
                    className="flex-1 hover:bg-[#2b3031] px-2 py-1 rounded-lg"
                    onClick={() =>
                      setIsOpenCalendarDropdown(!isOpenCalendarDropdown)
                    }
                  >
                    <div className="flex gap-2 items-center">
                      <span className="text-[#a1a2a3] font-extralight">
                        {defaultCalendar?.title}
                      </span>
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: selectedColor }}
                      />
                    </div>
                  </button>
                  <button
                    className="hover:bg-[#2b3031] px-2 py-1 rounded-lg"
                    onClick={() => setIsOpenColorPicker(!isOpenColorPicker)}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                      />
                    </svg>
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {isOpenCalendarDropdown && (
                    <div className="bg-[#282a2c] rounded-lg p-2">
                      {myCalendars.map((calendar) => (
                        <button
                          key={calendar._id}
                          className="w-full text-left px-3 py-2 hover:bg-[#3a3c3e] rounded flex items-center gap-2"
                          onClick={() => {
                            setDefaultCalendar(calendar);
                            setSelectedColor(calendar.color);
                            setIsOpenCalendarDropdown(false);
                          }}
                        >
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: calendar.color }}
                          />
                          <span className="text-[#a1a2a3] font-extralight">
                            {calendar.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {isOpenColorPicker && (
                    <div className="bg-[#282a2c] rounded-lg p-2">
                      <div className="grid grid-cols-7 gap-2">
                        {colors.map((color) => (
                          <button
                            key={color}
                            className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                              selectedColor === color
                                ? "ring-2 ring-white ring-offset-2 ring-offset-[#282a2c]"
                                : ""
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => {
                              setSelectedColor(color);
                              setIsOpenColorPicker(false);
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Save button */}
          <div className="flex justify-end">
            <button
              className="w-fit px-6 bg-[#a8c7fa] hover:bg-[#7a9edc] text-[#2a4a88] py-2 rounded-full transition-colors"
              onClick={handleSave}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
