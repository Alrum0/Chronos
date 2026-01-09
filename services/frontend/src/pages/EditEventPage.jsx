import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { updateEvent } from "../http/eventApi.js";
import { searchEventParticipants } from "../http/userApi";
import { colors } from "../utils/colors";
import RemindersInput, {
  DEFAULT_REMINDERS,
} from "../components/RemindersInput";

import CheckIcon from "../assets/Icon/check-icon.svg?react";
import PlusIcon from "../assets/Icon/plus-icon.svg?react";
import QuestionIcon from "../assets/Icon/question-icon.svg?react";
import { useNotification } from "../contexts/NotificationContext.jsx";
import { AxiosError } from "axios";

export default function EditEventPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { event } = location.state || {};
  const { myCalendars } = useSelector((state) => state.calendars);

  const [eventTitle, setEventTitle] = useState(event?.title || "");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [fullDay, setFullDay] = useState(event?.fullDay || false);
  const [recurrence, setRecurrence] = useState("Does not repeat");
  const [isRecurrenceDropdownOpen, setIsRecurrenceDropdownOpen] =
    useState(false);
  const [customDays, setCustomDays] = useState([]);
  const [recurringStartDate, setRecurringStartDate] = useState("");
  const [recurringEndDate, setRecurringEndDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [meetingLink, setMeetingLink] = useState(event?.meetingLink || "");
  const [eventType, setEventType] = useState(
    event?.type
      ? event.type.charAt(0).toUpperCase() + event.type.slice(1)
      : "Event"
  );
  const [reminders, setReminders] = useState(
    event?.reminders || DEFAULT_REMINDERS
  );
  const [selectedCalendar, setSelectedCalendar] = useState(
    event?.calendarId || ""
  );

  const { showNotification } = useNotification();
  const [isCalendarDropdownOpen, setIsCalendarDropdownOpen] = useState(false);
  const [description, setDescription] = useState(event?.description || "");
  const [guests, setGuests] = useState(event?.users || []);
  const [guestInput, setGuestInput] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchTimerRef = useRef(null);
  const [openRoleDropdown, setOpenRoleDropdown] = useState(null);
  const [selectedColor, setSelectedColor] = useState(event?.color || "");
  const [isOpenColorPicker, setIsOpenColorPicker] = useState(false);
  const [colorExplicitlyChosen, setColorExplicitlyChosen] = useState(false);

  const recurrenceOptions = [
    "Does not repeat",
    "Daily",
    "Weekly",
    "Monthly",
    "Annually",
    "Every weekday (Mon-Fri)",
    "Custom days",
  ];

  useEffect(() => {
    if (!event) {
      navigate("/calendar");
      return;
    }

    const start = new Date(event.startDate);
    const end = new Date(event.endDate);

    setStartDate(
      `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(start.getDate()).padStart(2, "0")}`
    );
    setStartTime(
      `${String(start.getHours()).padStart(2, "0")}:${String(
        start.getMinutes()
      ).padStart(2, "0")}`
    );
    setEndDate(
      `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(end.getDate()).padStart(2, "0")}`
    );
    setEndTime(
      `${String(end.getHours()).padStart(2, "0")}:${String(
        end.getMinutes()
      ).padStart(2, "0")}`
    );

    if (event.recurring?.pattern && event.recurring.pattern !== "none") {
      const patternMap = {
        daily: "Daily",
        weekly: "Weekly",
        monthly: "Monthly",
        yearly: "Annually",
      };
      if (
        event.recurring.daysOfWeek?.length === 5 &&
        [1, 2, 3, 4, 5].every((d) => event.recurring.daysOfWeek.includes(d))
      ) {
        setRecurrence("Every weekday (Mon-Fri)");
      } else if (event.recurring.daysOfWeek?.length > 0) {
        setRecurrence("Custom days");
        setCustomDays(event.recurring.daysOfWeek);
      } else {
        setRecurrence(patternMap[event.recurring.pattern] || "Does not repeat");
      }
      if (event.recurring.startDate) {
        const rs = new Date(event.recurring.startDate);
        setRecurringStartDate(
          `${rs.getFullYear()}-${String(rs.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(rs.getDate()).padStart(2, "0")}`
        );
      }
      if (event.recurring.endDate) {
        const re = new Date(event.recurring.endDate);
        setRecurringEndDate(
          `${re.getFullYear()}-${String(re.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(re.getDate()).padStart(2, "0")}`
        );
      }
    }
  }, [event, navigate]);

  const handleSave = async () => {
    const getDateTimeISO = (date, time, isFullDay, isEnd = false) => {
      if (isFullDay) {
        const t = isEnd ? "23:59" : "00:00";
        return new Date(`${date}T${t}`).toISOString();
      }
      const t = time || (isEnd ? "23:59" : "00:00");
      return new Date(`${date}T${t}`).toISOString();
    };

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
    } else if (recurrence === "Custom days" && customDays.length > 0) {
      recurring.daysOfWeek = customDays.sort((a, b) => a - b);
    }
    if (pattern !== "none") {
      recurring.interval = 1;
      if (recurringStartDate) {
        const [y, m, d] = recurringStartDate.split("-").map(Number);
        recurring.startDate = new Date(y, m - 1, d).toISOString();
      } else {
        recurring.startDate = getDateTimeISO(
          startDate,
          startTime,
          fullDay,
          false
        );
      }
      if (recurringEndDate) {
        const [y, m, d] = recurringEndDate.split("-").map(Number);
        recurring.endDate = new Date(y, m - 1, d, 23, 59, 59).toISOString();
      }
    }

    const updatedEventData = {
      title: eventTitle,
      type: eventType.toLowerCase(),
      startDate: getDateTimeISO(startDate, startTime, fullDay, false),
      endDate: getDateTimeISO(endDate, endTime, fullDay, true),
      fullDay,
      recurring,
      location: eventLocation,
      reminders: reminders.filter((r) => r >= 0),
      calendarId: selectedCalendar,
      description,
      meetingLink: meetingLink || "",
      calendarIds: guests
        .map((g) => {
          if (g.email && String(g._id).startsWith("email_")) {
            return { email: g.email, role: g.role || "attendee" };
          }

          const calId = g.calendarId || g.defaultCalendar?._id;
          if (calId) {
            return { calendarId: calId, role: g.role || "attendee" };
          }
          return null;
        })
        .filter(Boolean),
      ...(colorExplicitlyChosen && selectedColor && { color: selectedColor }),
    };
    try {
      await updateEvent(event._id, updatedEventData);
      navigate("/calendar");
    } catch (error) {
      if (error instanceof AxiosError) {
        showNotification(
          "Failed to update event, " + error.response.data.error,
          "error"
        );
      }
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
            selectedCalendar || event?.calendarId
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

  const handleGuestRoleChange = (guestId, newRole) => {
    setGuests(
      guests.map((guest) =>
        guest._id === guestId ? { ...guest, role: newRole } : guest
      )
    );
    setOpenRoleDropdown(null);
  };

  const getCalendarColor = (calendarId) => {
    if (!myCalendars || myCalendars.length === 0) return "#a8c7fa";
    const calendar = myCalendars.find((cal) => cal._id === calendarId);
    return calendar?.color || "#a8c7fa";
  };

  return (
    <div className="min-h-screen bg-[#1e1f20] text-white">
      <div className="fixed top-0 left-0 right-0 bg-[#1e1f20] border-b border-[#2a2a2a] px-6 py-4 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/calendar")}
            className="text-gray-400 hover:text-white"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
          <h1 className="text-xl font-medium">{event?.title || "Event"}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 text-sm text-gray-300 hover:bg-[#2a2a2a] rounded-lg transition-colors">
            More actions
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium"
          >
            Save
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto py-6 px-6 pt-20">
        <div className="space-y-5">
          <div>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  value={eventTitle}
                  disabled={event.role == "organizer" ? false : true}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Add title"
                  className="w-full bg-transparent text-4xl font-semibold border-b-2 border-[#3a3a3a] text-white placeholder-gray-600 outline-none focus:border-[#a8c7fa] transition-colors"
                />
              </div>
              <div className="relative pb-1">
                <button
                  className="w-10 h-10 rounded-lg transition-all duration-100 border border-[#3a3c3e] hover:border-[#a8c7fa] flex items-center justify-center"
                  onClick={() => setIsOpenColorPicker(!isOpenColorPicker)}
                  title="Event color"
                >
                  <div
                    className="w-6 h-6 rounded-md"
                    style={{ backgroundColor: selectedColor || "#a8c7fa" }}
                  />
                </button>

                {isOpenColorPicker && (
                  <div className="absolute top-full right-0 mt-2 bg-[#1e1f20] rounded-lg shadow-lg z-50 p-3 pr-7 border border-[#3a3c3e]">
                    <div className="grid grid-cols-6 gap-7">
                      {colors.map((color) => (
                        <button
                          key={color}
                          className={`w-5 h-5 rounded-full transition-all hover:scale-110 ${
                            selectedColor === color
                              ? "ring-2 ring-offset-2 ring-offset-[#1e1f20] ring-[#a8c7fa]"
                              : ""
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => {
                            setSelectedColor(color);
                            setColorExplicitlyChosen(true);
                            setIsOpenColorPicker(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              {["Event", "Meeting", "Task", "Reminder"].map((type) => (
                <button
                  key={type}
                  className={`text-white px-3 py-1.5 rounded-lg text-sm ${
                    eventType === type
                      ? "bg-[#184a77]"
                      : "hover:bg-[#343537] bg-[#282a2c]"
                  }`}
                  onClick={() => setEventType(type)}
                  disabled={event.role !== "organizer"}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 flex justify-center pt-2.5">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-3">
                <input
                  type="date"
                  value={startDate}
                  disabled={event.role == "organizer" ? false : true}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-[#2a2a2a] text-white px-3 py-2 rounded-lg text-sm border border-[#3a3a3a] focus:border-[#a8c7fa] focus:outline-none scheme-dark"
                />
                {!fullDay && (
                  <>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="bg-[#2a2a2a] text-white px-3 py-2 rounded-lg text-sm border border-[#3a3a3a] focus:border-[#a8c7fa] focus:outline-none scheme-dark"
                    />
                    <span className="text-gray-400">–</span>
                    <input
                      type="time"
                      value={endTime}
                      disabled={event.role == "organizer" ? false : true}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="bg-[#2a2a2a] text-white px-3 py-2 rounded-lg text-sm border border-[#3a3a3a] focus:border-[#a8c7fa] focus:outline-none scheme-dark"
                    />
                  </>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer relative group">
                <input
                  type="checkbox"
                  id="allDay"
                  checked={fullDay}
                  disabled={event.role == "organizer" ? false : true}
                  onChange={(e) => setFullDay(e.target.checked)}
                  className="hidden peer"
                />
                <div className="relative">
                  <span
                    className={`absolute -inset-3 rounded-full opacity-0 transition-color duration-400 pointer-events-none group-hover:opacity-30 ${
                      fullDay ? "bg-[#243153]" : "bg-[#34373a]"
                    }`}
                  />
                  <div
                    className={`relative w-4.5 h-4.5 rounded-xs transition-colors duration-300 ${
                      fullDay
                        ? "bg-[#a8c7fa]"
                        : "bg-transparent border-2 border-white"
                    }`}
                  >
                    <svg
                      className={`${
                        fullDay ? "block" : "hidden"
                      } w-full h-full text-black`}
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
                  </div>
                </div>
                <span className="text-sm text-gray-300">All day</span>
              </label>
              <div className="relative">
                <button
                  onClick={() =>
                    setIsRecurrenceDropdownOpen(!isRecurrenceDropdownOpen)
                  }
                  className="text-sm text-gray-300 hover:text-white flex items-center gap-2"
                >
                  {recurrence}
                  <svg
                    className="w-4 h-4"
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
                  <div className="absolute top-full left-0 mt-1 bg-[#2a2a2a] border border-[#3a3a3a] rounded-lg shadow-lg py-1 z-10 min-w-[250px]">
                    {recurrenceOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => {
                          setRecurrence(option);
                          if (option !== "Custom days") setCustomDays([]);
                          setIsRecurrenceDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#3a3a3a] transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {recurrence === "Custom days" && (
                <div className="flex gap-1 mt-2">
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
                              : "bg-[#3a3a3a] text-gray-300 hover:bg-[#4a4a4a]"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    }
                  )}
                </div>
              )}
              {recurrence !== "Does not repeat" && (
                <div className="flex gap-2 items-center mt-2">
                  <span className="text-xs text-gray-400">From</span>
                  <input
                    type="date"
                    value={recurringStartDate}
                    onChange={(e) => setRecurringStartDate(e.target.value)}
                    className="bg-[#2a2a2a] text-white px-2 py-1 rounded text-xs border border-[#3a3a3a] focus:border-[#a8c7fa] outline-none scheme-dark"
                  />
                  <span className="text-xs text-gray-400">to</span>
                  <input
                    type="date"
                    value={recurringEndDate}
                    onChange={(e) => setRecurringEndDate(e.target.value)}
                    className="bg-[#2a2a2a] text-white px-2 py-1 rounded text-xs border border-[#3a3a3a] focus:border-[#a8c7fa] outline-none scheme-dark"
                    placeholder="Optional"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 flex justify-center pt-2.5">
              <svg
                className="w-5 h-5 text-gray-400"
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
            <RemindersInput
              reminders={reminders}
              setReminders={setReminders}
              disabled={event.role !== "organizer"}
              variant="edit"
            />
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 flex justify-center pt-2.5">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <div className="flex-1 space-y-2">
              <form onSubmit={handleAddGuestByEmail} className="relative">
                <input
                  type="text"
                  value={guestInput}
                  onChange={(e) => handleGuestInputChange(e.target.value)}
                  onBlur={() =>
                    setTimeout(() => setShowSearchDropdown(false), 200)
                  }
                  placeholder="Search for people or enter email"
                  disabled={event.role == "organizer" ? false : true}
                  className="flex-1 bg-transparent text-white placeholder-gray-500 border-b border-[#3a3a3a] outline-none focus:border-[#a8c7fa] py-2 w-full"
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
                <div className="space-y-2">
                  <div className="text-sm text-gray-400">
                    {guests.length} guest{guests.length === 1 ? "" : "s"}
                  </div>
                  {guests.map((guest) => (
                    <div key={guest._id} className="space-y-2">
                      <div className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3 flex-1">
                          {guest.photoUrl ? (
                            <div className="relative">
                              <img
                                src={guest.photoUrl}
                                alt={guest.fullName}
                                className="w-7 h-7 rounded-full"
                              />
                              <div
                                className={`absolute bottom-0 -right-1.5 w-3.5 h-3.5 rounded-full ${
                                  guest.attend === "YES"
                                    ? "bg-[#ceead6] border border-[#6b766f]"
                                    : guest.attend === "NO"
                                    ? "bg-[#fbd3ce] border border-[#6b766f]"
                                    : guest.attend === "MAYBE"
                                    ? "bg-[#e8eaed] border border-[#6b766f]"
                                    : ""
                                }`}
                              >
                                {guest.attend === "YES" && (
                                  <CheckIcon className="w-3 h-3 text-[#3a8f5a] mx-auto" />
                                )}
                                {guest.attend === "NO" && (
                                  <PlusIcon className="w-3 h-3 text-[#d93025] mx-auto rotate-45" />
                                )}
                                {guest.attend === "MAYBE" && (
                                  <QuestionIcon className="w-3 h-3 text-[#6e7274] mx-auto" />
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#a8c7fa] flex items-center justify-center text-[#1e1f20] text-sm font-medium">
                              {(guest.login || guest.email)[0].toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="text-sm text-white flex flex-col">
                              <span>{guest.fullName}</span>
                              <span>{guest.email}</span>
                            </div>
                          </div>
                          <div className="relative">
                            <button
                              disabled={
                                event.role == "organizer" ? false : true
                              }
                              onClick={() =>
                                setOpenRoleDropdown(
                                  openRoleDropdown === guest._id
                                    ? null
                                    : guest._id
                                )
                              }
                              className="bg-[#2a2a2a] text-white text-xs px-3 py-1.5 rounded-lg border border-[#3a3a3a] hover:border-[#a8c7fa] focus:border-[#a8c7fa] focus:outline-none cursor-pointer flex items-center gap-2 min-w-[100px] justify-between"
                            >
                              {guest.role === "organizer"
                                ? "Organizer"
                                : "Attendee"}
                              <svg
                                className="w-3 h-3 text-gray-400"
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
                            {openRoleDropdown === guest._id && (
                              <div className="absolute top-full right-0 mt-1 bg-[#2a2a2a] border border-[#3a3a3a] rounded-lg shadow-lg py-1 z-10 min-w-full">
                                <button
                                  onClick={() =>
                                    handleGuestRoleChange(
                                      guest._id,
                                      "organizer"
                                    )
                                  }
                                  className="w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-[#3a3a3a] transition-colors"
                                >
                                  Organizer
                                </button>
                                <button
                                  onClick={() =>
                                    handleGuestRoleChange(guest._id, "attendee")
                                  }
                                  className="w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-[#3a3a3a] transition-colors"
                                >
                                  Attendee
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveGuest(guest._id)}
                          className="text-gray-400 hover:text-white ml-2"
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
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 flex justify-center pt-2.5">
              <div
                className="w-4 h-4 rounded-full"
                style={{
                  backgroundColor: getCalendarColor(selectedCalendar),
                }}
              />
            </div>
            <div className="flex-1 relative">
              <button
                onClick={() =>
                  setIsCalendarDropdownOpen(!isCalendarDropdownOpen)
                }
                className="w-full text-left bg-transparent text-white py-2 cursor-pointer hover:bg-[#2a2a2a] rounded-lg px-2 transition-colors flex items-center justify-between"
              >
                <span>
                  {myCalendars && myCalendars.length > 0
                    ? myCalendars.find((cal) => cal._id === selectedCalendar)
                        ?.title || "Select calendar"
                    : "Loading calendars..."}
                </span>
                <svg
                  className="w-4 h-4 text-gray-400"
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
              {isCalendarDropdownOpen &&
                myCalendars &&
                myCalendars.length > 0 && (
                  <div className="absolute top-full left-0 mt-1 bg-[#2a2a2a] border border-[#3a3a3a] rounded-lg shadow-lg py-1 z-10 w-full">
                    {myCalendars.map((calendar) => (
                      <button
                        key={calendar._id}
                        onClick={() => {
                          setSelectedCalendar(calendar._id);
                          setIsCalendarDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#3a3a3a] transition-colors flex items-center gap-3"
                      >
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: calendar.color }}
                        />
                        {calendar.title}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          </div>
          <div className="flex items-start gap-3"></div>
          {(eventType === "Event" || eventType === "Meeting") && (
            <div className="flex items-center gap-3">
              <div className="w-6 flex justify-center">
                <svg
                  className="w-5 h-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    e
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <input
                type="url"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="Add meeting link (Zoom, Google Meet, etc.)"
                className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none focus:outline-none py-2"
              />
            </div>
          )}
          <div className="flex items-start gap-3">
            <div className="w-6 flex justify-center pt-2.5">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h7"
                />
              </svg>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description"
              rows={4}
              className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none focus:outline-none resize-none py-2"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
