import { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { fetchCalendars } from "../store/features/calendarsSlice";
import { setGoogleSync } from "../http/userApi";
import { setGoogleCalendarSync } from "../store/features/userSlice";
import { useNotification } from "../contexts/NotificationContext";

import ExitIcon from "../assets/Icon/exit-icon.svg?react";
import GoogleIcon from "../assets/Icon/google-icon.webp";

export default function ExportSettingsPage() {
  const [selectedCalendar, setSelectedCalendar] = useState("");
  const [selectedCalendarName, setSelectedCalendarName] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isSyncEnabled, setIsSyncEnabled] = useState(false);
  const [isTogglingSync, setIsTogglingSync] = useState(false);
  const dispatch = useDispatch();
  const dropdownRef = useRef(null);
  const { showNotification } = useNotification();
  const { myCalendars, otherCalendars } = useSelector(
    (state) => state.calendars
  );
  const user = useSelector((state) => state.user);

  const allCalendars = [...myCalendars, ...otherCalendars];

  useEffect(() => {
    if (user?._id && myCalendars.length === 0 && otherCalendars.length === 0) {
      dispatch(fetchCalendars(user._id));
    }
  }, [user, myCalendars.length, otherCalendars.length, dispatch]);

  useEffect(() => {
    if (allCalendars.length > 0 && !selectedCalendar) {
      const firstCalendar = allCalendars[0];
      setSelectedCalendar(firstCalendar._id);
      setSelectedCalendarName(firstCalendar.title);
    }
  }, [allCalendars, selectedCalendar]);

  useEffect(() => {
    if (user?.googleCalendarSync !== undefined) {
      setIsSyncEnabled(user.googleCalendarSync);
    }
  }, [user]);

  const handleSetSync = async (enabled) => {
    setIsTogglingSync(true);
    try {
      const response = await setGoogleSync(enabled);

      if (response.data.requiresAuth) {
        window.open(response.data.authUrl, "_self");
        return;
      }

      setIsSyncEnabled(response.data.googleCalendarSync);
      dispatch(setGoogleCalendarSync(response.data.googleCalendarSync));
      showNotification(
        response.data.googleCalendarSync
          ? "Google Calendar sync enabled"
          : "Google Calendar sync disabled",
        "success"
      );
    } catch (error) {
      console.error("Error setting sync:", error);
      showNotification("Failed to update Google Calendar sync", "error");
    } finally {
      setIsTogglingSync(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCalendarSelect = (calendar) => {
    setSelectedCalendar(calendar._id);
    setSelectedCalendarName(calendar.title);
    setIsDropdownOpen(false);
    setIsFocused(false);
  };

  const handleInputFocus = () => {
    setIsFocused(true);
    setIsDropdownOpen(true);
  };

  const handleInputClick = () => {
    setIsFocused(true);
    setIsDropdownOpen(true);
  };

  return (
    <>
      <div className="ml-40 mt-10 overflow-y-auto h-[calc(100vh-8rem)] pr-6">
        <div className="w-110">
          <div>
            <h2 className="font-extralight text-(--color-text-primary)">
              Import
            </h2>
            <div className="relative mt-4 w-80">
              <input type="file" id="import" className="hidden" />
              <label
                htmlFor="import"
                className="
                        block w-full px-4 py-3 rounded-md
                        bg-[#282a2c] text-[#a1a2a3] font-extralight
                        focus-within:border-b-3 focus-within:border-[#a8c7fa]
                        hover:bg-[#3a3c3e]
                        cursor-pointer
                        transition-all duration-100
                        relative
                        "
              >
                <ExitIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 -rotate-90" />
                <span className=" ml-8 text-(--color-text-primary)">
                  Select a file to import
                </span>
              </label>
              <div className="relative mt-2" ref={dropdownRef}>
                <input
                  type="text"
                  name="calendar"
                  id="calendar"
                  className="peer  outline-0 px-2 pl-4 pb-1 pt-5 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-[#282a2c] cursor-pointer"
                  placeholder=" "
                  value={selectedCalendarName}
                  onFocus={handleInputFocus}
                  onClick={handleInputClick}
                  readOnly
                />
                <label
                  htmlFor="calendar"
                  className="absolute top-5 left-1 text-gray-500 transition-all duration-200 bg-[#282a2c] px-1 pointer-events-none
                peer-focus:-translate-y-5 peer-focus:scale-85
                peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                >
                  Select Calendar
                </label>

                {isDropdownOpen && allCalendars.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#282a2c]  rounded-sm overflow-hidden z-50 max-h-48 overflow-y-auto">
                    {allCalendars.map((calendar) => (
                      <div
                        key={calendar._id}
                        className="px-3 py-2 hover:bg-[#3a3c3e] cursor-pointer flex items-center gap-2 text-(--color-text-primary)"
                        onMouseDown={() => handleCalendarSelect(calendar)}
                      >
                        <span>{calendar.title}</span>
                      </div>
                    ))}
                  </div>
                )}

                {allCalendars.length === 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#282a2c] border border-[#9fa1a0] rounded-sm px-3 py-2 text-[#a1a2a3]">
                    Loading calendars...
                  </div>
                )}
              </div>
            </div>
            <span className="text-(--color-text-primary) font-extralight text-[12px] mt-3 block">
              You can import event data in iCalendar (ICS/VCS) and CSV formats.
            </span>
            <button className="mt-4 px-6 py-2 border border-[#a1a2a3] text-(--color-text-primary) rounded-full hover:bg-[#4a4c4e] transition-all duration-100">
              Import
            </button>
          </div>

          <div className="mt-10">
            <h2 className="text-(--color-text-primary) font-extralight">
              Google Calendar
            </h2>
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <img src={GoogleIcon} alt="Google Icon" className="w-6 h-6" />
                <span className="text-(--color-text-primary)">
                  Sync with Google Calendar
                </span>
                <button
                  onClick={() => handleSetSync(!isSyncEnabled)}
                  disabled={isTogglingSync}
                  className={`relative ml-auto w-11 h-6 rounded-full transition-colors duration-200 ${
                    isSyncEnabled ? "bg-[#a8c7fa]" : "bg-[#5f6368]"
                  } ${
                    isTogglingSync
                      ? "opacity-50 cursor-not-allowed"
                      : "cursor-pointer"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                      isSyncEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {isSyncEnabled && (
                <p className="text-[#81c995] text-sm flex items-center gap-2">
                  <span className="w-2 h-2 bg-[#81c995] rounded-full" />
                  Your Google Calendar events are being synchronized
                </p>
              )}
              {!isSyncEnabled && (
                <p className="text-gray-400 text-xs">
                  Enable to sync events from your Google Calendar
                </p>
              )}
            </div>
          </div>

          <div className="mt-24">
            <h2 className="font-extralight text-(--color-text-primary) mb-2">
              Export
            </h2>

            {myCalendars.map((calendar) => (
              <div
                key={calendar?._id}
                className={`flex items-center gap-6 pl-0 pt-2 px-2 pr-3 rounded-r-full w-full `}
              >
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: calendar?.color }}
                />
                <span className="text-(--color-text-primary) font-extralight">
                  {calendar?.title}
                </span>
              </div>
            ))}

            <span className="text-(--color-text-primary) font-extralight text-[12px] mt-2 block">
              You can download all the calendars avaliable to you for viewing
              and editing in one archive.
            </span>

            <button className="mt-4 px-6 py-2 border border-[#a1a2a3] text-(--color-text-primary) rounded-full hover:bg-[#4a4c4e] transition-all duration-100">
              Export
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
