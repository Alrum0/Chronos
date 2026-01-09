import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import MenuIcon from "../../assets/Icon/menu-icon-2.svg?react";
import ClockIcon from "../../assets/Icon/clock-icon.svg?react";
import UsersIcon from "../../assets/Icon/users-icon.svg?react";
import CalendarIcon from "../../assets/Icon/calendar-icon.svg?react";
import RemindersInput, { DEFAULT_REMINDERS } from "../RemindersInput";

import { useState, useEffect, useRef } from "react";
import { useDrag } from "@use-gesture/react";
import { useSelector } from "react-redux";
import { colors } from "../../utils/colors";
import { searchEventParticipants } from "../../http/userApi";

export default function CreateEventModal({
  selectedTimeRange,
  isOpen,
  onClose,
  onSave,
  onColorChange,
  onTimeRangeChange,
}) {
  const [eventType, setEventType] = useState("Event");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [defaultCalendar, setDefaultCalendar] = useState(null);
  const [isOpenCalendarDropdown, setIsOpenCalendarDropdown] = useState(false);
  const [isOpenColorPicker, setIsOpenColorPicker] = useState(false);
  const [selectedColor, setSelectedColor] = useState("#a8c7fa");
  const [colorExplicitlyChosen, setColorExplicitlyChosen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [recurrence, setRecurrence] = useState("Does not repeat");
  const [isRecurrenceDropdownOpen, setIsRecurrenceDropdownOpen] =
    useState(false);
  const [customDays, setCustomDays] = useState([]);
  const [recurringStartDate, setRecurringStartDate] = useState("");
  const [recurringEndDate, setRecurringEndDate] = useState("");
  const [fullDay, setFullDay] = useState(false);
  const [guests, setGuests] = useState([]);
  const [guestInput, setGuestInput] = useState("");
  const [reminders, setReminders] = useState(DEFAULT_REMINDERS);
  const [meetingLink, setMeetingLink] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchTimerRef = useRef(null);
  const [modalPosition, setModalPosition] = useState({
    x: Math.max(20, (window.innerWidth - 500) / 2),
    y: Math.max(20, window.innerHeight * 0.15),
  });

  const myCalendarsRaw = useSelector((state) => state.calendars.myCalendars);
  const otherCalendarsRaw = useSelector(
    (state) => state.calendars.otherCalendars
  );
  const myCalendars = [...myCalendarsRaw, ...otherCalendarsRaw]
    .flat()
    .filter((c) => !c.systemCalendar);

  useEffect(() => {
    if (myCalendars.length > 0 && !defaultCalendar) {
      setDefaultCalendar(myCalendars[0]);
      const color = myCalendars[0]?.color || "#a8c7fa";
      setSelectedColor(color);
      if (onColorChange) {
        onColorChange(color);
      }
    }
  }, [myCalendarsRaw, otherCalendarsRaw]);

  useEffect(() => {
    if (selectedTimeRange) {
      const start = selectedTimeRange.start;
      const end = selectedTimeRange.end;

      const year = start.getFullYear();
      const month = String(start.getMonth() + 1).padStart(2, "0");
      const day = String(start.getDate()).padStart(2, "0");
      setStartDate(`${year}-${month}-${day}`);

      setStartTime(start.toTimeString().slice(0, 5));
      setEndTime(end.toTimeString().slice(0, 5));
    } else {
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      setStartDate(`${year}-${month}-${day}`);

      setStartTime(now.toTimeString().slice(0, 5));
      setEndTime(oneHourLater.toTimeString().slice(0, 5));
    }
  }, [selectedTimeRange]);

  const handleDateTimeChange = (newStartDate, newStartTime, newEndTime) => {
    if (onTimeRangeChange && newStartDate && newStartTime && newEndTime) {
      const [startHours, startMinutes] = newStartTime.split(":");
      const [endHours, endMinutes] = newEndTime.split(":");

      const startDateTime = new Date(newStartDate);
      startDateTime.setHours(parseInt(startHours), parseInt(startMinutes));

      const endDateTime = new Date(newStartDate);
      endDateTime.setHours(parseInt(endHours), parseInt(endMinutes));

      onTimeRangeChange({
        start: startDateTime,
        end: endDateTime,
      });
    }
  };

  const handleGuestInputChange = async (value) => {
    setGuestInput(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (value.trim().length >= 2) {
      searchTimerRef.current = setTimeout(async () => {
        try {
          const response = await searchEventParticipants(
            value,
            defaultCalendar?._id
          );
          setSearchResults(response.data.users || []);
          setShowSearchDropdown(true);
        } catch (error) {
          console.error("Search failed:", error);
          setSearchResults([]);
        }
      }, 300);
    } else {
      setSearchResults([]);
      setShowSearchDropdown(false);
    }
  };

  const handleAddGuest = (user) => {
    if (!guests.find((g) => g._id === user._id || g.email === user.email)) {
      setGuests([...guests, { ...user, role: "attendee" }]);
    }
    setGuestInput("");
    setSearchResults([]);
    setShowSearchDropdown(false);
  };

  const handleAddGuestByEmail = (e) => {
    e.preventDefault();
    const email = guestInput.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && emailRegex.test(email)) {
      if (!guests.find((g) => g.email === email)) {
        setGuests([
          ...guests,
          { email, role: "attendee", _id: `email_${Date.now()}` },
        ]);
      }
      setGuestInput("");
      setSearchResults([]);
      setShowSearchDropdown(false);
    }
  };

  const handleRemoveGuest = (guestId) => {
    setGuests(guests.filter((g) => g._id !== guestId));
  };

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

  if (!isOpen) return null;

  return (
    <div
      className={`absolute  bg-[#1e1f20] w-125 z-50 rounded-4xl max-h-[70vh] flex flex-col`}
      style={{
        top: modalPosition.y,
        left: modalPosition.x,
      }}
    >
      <div
        {...bindDrag()}
        className="w-full flex justify-between items-center hover:cursor-move hover:bg-[#343537] rounded-t-4xl pt-3 pb-1  px-4 flex-shrink-0"
      >
        <MenuIcon className="w-6 h-6 text-(--color-text-primary)" />
        <PlusIcon
          className="w-6 h-6 rotate-45 text-(--color-text-primary) cursor-pointer"
          onClick={onClose}
        />
      </div>
      <div className="p-4 pt-2 overflow-y-auto flex-1">
        <div className="ml-8">
          <input
            type="text"
            id="event-title"
            className="w-full pb-1 border-b border-[#3b3d3c] text-[#c2c2c3] focus:outline-none focus:border-[#accbff] focus:border-b-2 bg-transparent placeholder:text-(--color-text-primary) text-2xl"
            placeholder="Enter title"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
          />
        </div>
        <div className="ml-8 mt-4 flex gap-2">
          {["Event", "Meeting", "Task", "Reminder"].map((type) => (
            <button
              key={type}
              className={`text-(--color-text-primary) px-2 py-2 rounded-lg ${
                eventType === type ? "bg-[#184a77]" : "hover:bg-[#343537]"
              }`}
              onClick={() => setEventType(type)}
            >
              {type}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center text-(--color-text-primary) gap-3">
          <ClockIcon className="w-5 h-5 inline-block text-(--color-text-primary) mr-2" />
          <div className="flex flex-col gap-2 flex-1">
            {eventType !== "Task" ? (
              <>
                <div className="flex gap-2 items-center">
                  <div className="flex-3 relative">
                    <input
                      type="date"
                      className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] focus:ring-1 focus:ring-[#a8c7fa] hover:bg-[#3a3c3e] outline-none cursor-pointer"
                      style={{
                        colorScheme: "dark",
                      }}
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        handleDateTimeChange(
                          e.target.value,
                          startTime,
                          endTime
                        );
                      }}
                    />
                  </div>
                  {!fullDay && (
                    <>
                      <div className="flex-1 relative">
                        <input
                          type="time"
                          className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] focus:ring-1 focus:ring-[#a8c7fa] hover:bg-[#3a3c3e] outline-none text-sm cursor-pointer"
                          style={{
                            colorScheme: "dark",
                          }}
                          value={startTime}
                          onChange={(e) => {
                            setStartTime(e.target.value);
                            handleDateTimeChange(
                              startDate,
                              e.target.value,
                              endTime
                            );
                          }}
                        />
                      </div>
                      <span className="text-gray-400">-</span>
                      <div className="flex-1 relative">
                        <input
                          type="time"
                          className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] focus:ring-1 focus:ring-[#a8c7fa] hover:bg-[#3a3c3e] outline-none text-sm cursor-pointer"
                          style={{
                            colorScheme: "dark",
                          }}
                          value={endTime}
                          onChange={(e) => {
                            setEndTime(e.target.value);
                            handleDateTimeChange(
                              startDate,
                              startTime,
                              e.target.value
                            );
                          }}
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fullDay}
                      onChange={(e) => setFullDay(e.target.checked)}
                      className="hidden"
                    />
                    <div className="w-5 h-5 rounded border-2 border-[#5f6368] flex items-center justify-center transition-colors hover:border-[#a8c7fa]">
                      {fullDay && (
                        <svg
                          className="w-4 h-4 text-[#a8c7fa]"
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
                    </div>
                    <span className="text-sm text-[#e8eaed]">All day</span>
                  </label>
                </div>
              </>
            ) : (
              <div className="flex gap-2 items-center">
                <div className="flex-1 relative">
                  <input
                    type="date"
                    className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] focus:ring-1 focus:ring-[#a8c7fa] hover:bg-[#3a3c3e] outline-none cursor-pointer"
                    style={{
                      colorScheme: "dark",
                    }}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (onTimeRangeChange && e.target.value) {
                        const taskDate = new Date(e.target.value);
                        taskDate.setHours(0, 0, 0, 0);
                        const taskEndDate = new Date(e.target.value);
                        taskEndDate.setHours(23, 59, 59, 999);
                        onTimeRangeChange({
                          start: taskDate,
                          end: taskEndDate,
                        });
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="mb-4 mt-5 flex items-start text-(--color-text-primary) gap-3">
          <CalendarIcon className="w-5 h-5 mt-2.5" />
          <div className="flex-1 flex flex-col gap-3">
            <div className="relative">
              <button
                className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] hover:bg-[#3a3c3e] outline-none text-sm text-left flex justify-between items-center"
                onClick={() => {
                  setIsOpenCalendarDropdown(!isOpenCalendarDropdown);
                  setIsOpenColorPicker(false);
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor: defaultCalendar?.color || "#a8c7fa",
                    }}
                  />
                  <span>{defaultCalendar?.title || "Select calendar"}</span>
                </div>
                <svg
                  className={`w-4 h-4 transition-transform ${
                    isOpenCalendarDropdown ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {isOpenCalendarDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-[#1e1f20] border border-[#3c4043] rounded-lg shadow-lg z-60 max-h-48 overflow-y-auto">
                  {myCalendars.map((calendar) => (
                    <button
                      key={calendar._id}
                      className="w-full px-4 py-2.5 text-left text-[#e8eaed] hover:bg-[#3a3c3e] text-sm flex items-center gap-2"
                      onClick={() => {
                        setDefaultCalendar(calendar);
                        if (!colorExplicitlyChosen) {
                          setSelectedColor(calendar?.color || "#a8c7fa");
                          if (onColorChange)
                            onColorChange(calendar?.color || "#a8c7fa");
                        }
                        setIsOpenCalendarDropdown(false);
                      }}
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: calendar.color }}
                      />
                      <span>{calendar.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                className="w-full px-4 p-2.5 transition-all duration-200 rounded-lg text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] hover:bg-[#3a3c3e] outline-none text-sm text-left flex justify-between items-center"
                onClick={() => {
                  setIsOpenColorPicker(!isOpenColorPicker);
                  setIsOpenCalendarDropdown(false);
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: selectedColor }}
                  />
                  <span>Event color</span>
                </div>
                <svg
                  className={`w-4 h-4 transition-transform ${
                    isOpenColorPicker ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {isOpenColorPicker && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-[#1e1f20] border border-[#3c4043] rounded-lg shadow-lg z-60 p-2">
                  <div className="grid grid-cols-8 gap-1.5">
                    {colors.map((color) => (
                      <button
                        key={color}
                        className={`w-4 h-4 rounded-full transition-all ${
                          selectedColor === color
                            ? "ring-2 ring-offset-1 ring-offset-[#1e1f20] ring-[#a8c7fa]"
                            : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => {
                          setSelectedColor(color);
                          setColorExplicitlyChosen(true);
                          if (onColorChange) onColorChange(color);
                          setIsOpenColorPicker(false);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        {(eventType === "Event" || eventType === "Meeting") && (
          <>
            <div className="mt-5 flex items-start text-(--color-text-primary) gap-3">
              <UsersIcon className="w-8 h-8 inline-block text-(--color-text-primary) -ml-1.5 mt-2" />
              <div className="flex-1">
                <form onSubmit={handleAddGuestByEmail} className="relative">
                  <input
                    type="text"
                    value={guestInput}
                    onChange={(e) => handleGuestInputChange(e.target.value)}
                    onBlur={() =>
                      setTimeout(() => setShowSearchDropdown(false), 200)
                    }
                    className="w-full px-4 p-2 transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm"
                    placeholder="Search for people or enter email"
                  />
                  {showSearchDropdown && searchResults.length > 0 && (
                    <div className="absolute z-50 mt-1 w-full bg-[#282a2c] border border-[#3c4043] rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {searchResults.map((user) => (
                        <div
                          key={user._id}
                          onClick={() => handleAddGuest(user)}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-[#3a3c3e] cursor-pointer"
                        >
                          {user.photoUrl ? (
                            <img
                              src={user.photoUrl}
                              alt={user.fullName}
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#a8c7fa] flex items-center justify-center text-[#1e1f20] text-sm font-medium">
                              {(user.login || user.email)[0].toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1 text-sm">
                            <div className="text-white">{user.fullName}</div>
                            <div className="text-gray-400 text-xs">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {showSearchDropdown &&
                    searchResults.length === 0 &&
                    guestInput.trim().length >= 2 && (
                      <div className="absolute z-50 mt-1 w-full bg-[#282a2c] border border-[#3c4043] rounded-lg shadow-lg px-4 py-2 text-sm text-gray-400">
                        No users found. Press Enter to add by email.
                      </div>
                    )}
                </form>
                {guests.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {guests.map((guest) => (
                      <div
                        key={guest._id}
                        className="flex items-center justify-between py-1 px-2 bg-[#282a2c] rounded"
                      >
                        <div className="flex items-center gap-2">
                          {guest.photoUrl ? (
                            <img
                              src={guest.photoUrl}
                              alt={guest.fullName || guest.email}
                              className="w-6 h-6 rounded-full"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-[#a8c7fa] flex items-center justify-center text-[#1e1f20] text-xs font-medium">
                              {(guest.fullName || guest.email)[0].toUpperCase()}
                            </div>
                          )}
                          <span className="text-sm text-white">
                            {guest.fullName || guest.email}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveGuest(guest._id)}
                          className="text-gray-400 hover:text-white"
                        >
                          <PlusIcon className="w-4 h-4 rotate-45" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-5 flex items-center text-(--color-text-primary) gap-3">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <div className="flex-1 relative">
                <button
                  type="button"
                  onClick={() =>
                    setIsRecurrenceDropdownOpen(!isRecurrenceDropdownOpen)
                  }
                  className="w-full px-4 p-2 text-left transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] hover:bg-[#3a3c3e] font-extralight outline-none text-sm flex justify-between items-center"
                >
                  {recurrence}
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      isRecurrenceDropdownOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
                {isRecurrenceDropdownOpen && (
                  <div className="absolute z-50 mt-1 w-full bg-[#282a2c] border border-[#3c4043] rounded-lg shadow-lg max-h-64 overflow-y-auto">
                    {[
                      "Does not repeat",
                      "Daily",
                      "Weekly",
                      "Monthly",
                      "Annually",
                      "Every weekday (Mon-Fri)",
                      "Custom days",
                    ].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setRecurrence(option);
                          if (option !== "Custom days") setCustomDays([]);
                          setIsRecurrenceDropdownOpen(false);
                        }}
                        className="w-full px-4 py-2.5 text-left text-[#e8eaed] hover:bg-[#3a3c3e] text-sm transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {recurrence !== "Does not repeat" && (
                <div className="flex gap-2 items-center ml-2">
                  <input
                    type="date"
                    value={recurringStartDate}
                    onChange={(e) => setRecurringStartDate(e.target.value)}
                    className="px-2 py-1.5 rounded text-xs text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] outline-none"
                    style={{ colorScheme: "dark" }}
                  />
                  <span className="text-[#9aa0a6] text-xs">to</span>
                  <input
                    type="date"
                    value={recurringEndDate}
                    onChange={(e) => setRecurringEndDate(e.target.value)}
                    className="px-2 py-1.5 rounded text-xs text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] outline-none"
                    style={{ colorScheme: "dark" }}
                  />
                </div>
              )}
            </div>
            {recurrence === "Custom days" && (
              <div className="mt-3 ml-9 flex gap-1">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day, i) => {
                    const dayNum = i === 6 ? 0 : i + 1;
                    const isSelected = customDays.includes(dayNum);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setCustomDays((prev) =>
                            isSelected
                              ? prev.filter((d) => d !== dayNum)
                              : [...prev, dayNum]
                          )
                        }
                        className={`w-9 h-9 rounded-full text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-[#a8c7fa] text-[#1e1f20]"
                            : "bg-[#3a3c3e] text-[#e8eaed] hover:bg-[#4a4c4e]"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </>
        )}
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
        {(eventType === "Event" || eventType === "Meeting") && (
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
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <input
              type="url"
              className="flex-1 px-4 p-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight outline-none text-sm"
              placeholder="Add meeting link (Zoom, Google Meet, etc.)"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
            />
          </div>
        )}
        {/* Reminders Section */}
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
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
          </div>
          <RemindersInput reminders={reminders} setReminders={setReminders} />
        </div>

        <div className="flex justify-end">
          <button
            className="w-fit px-6 bg-[#a8c7fa] hover:bg-[#7a9edc] text-[#2a4a88] py-2 rounded-full transition-colors"
            onClick={() => {
              if (onSave) {
                let startDateTime, endDateTime;

                const [hours, minutes] = startTime.split(":");
                const [endHours, endMinutes] = endTime.split(":");
                startDateTime = new Date(startDate);
                startDateTime.setHours(parseInt(hours), parseInt(minutes));
                endDateTime = new Date(startDate);
                endDateTime.setHours(parseInt(endHours), parseInt(endMinutes));

                const recurrenceMap = {
                  "Does not repeat": "none",
                  Daily: "daily",
                  Weekly: "weekly",
                  Monthly: "monthly",
                  Annually: "yearly",
                  "Every weekday (Mon-Fri)": "weekly",
                  "Custom days": "weekly",
                };
                const pattern = recurrenceMap[recurrence] || "none";
                const recurring = { pattern };
                if (recurrence === "Every weekday (Mon-Fri)") {
                  recurring.daysOfWeek = [1, 2, 3, 4, 5];
                } else if (
                  recurrence === "Custom days" &&
                  customDays.length > 0
                ) {
                  recurring.daysOfWeek = customDays.sort((a, b) => a - b);
                }
                if (pattern !== "none") {
                  recurring.interval = 1;
                  if (recurringStartDate) {
                    const [y, m, d] = recurringStartDate.split("-").map(Number);
                    recurring.startDate = new Date(y, m - 1, d);
                  } else {
                    recurring.startDate = startDateTime;
                  }
                  if (recurringEndDate) {
                    const [y, m, d] = recurringEndDate.split("-").map(Number);
                    recurring.endDate = new Date(y, m - 1, d, 23, 59, 59);
                  }
                }

                onSave({
                  title: eventTitle,
                  description: eventDescription,
                  calendarId: defaultCalendar?._id,
                  ...(colorExplicitlyChosen && { color: selectedColor }),
                  type: eventType.toLowerCase(),
                  startDate: startDateTime,
                  fullDay: fullDay,
                  endDate: endDateTime,
                  participants: guests,
                  recurring,
                });
              }
              setEventTitle("");
              setEventDescription("");
              onClose();
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
