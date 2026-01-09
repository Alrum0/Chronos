import PlusIcon from "../assets/Icon/plus-icon.svg?react";
import Chevron from "../assets/Icon/chevron.svg?react";
import Users from "../assets/Icon/users-icon.svg?react";
import TaskIconV2 from "../assets/Icon/task-v2-icon.png";
import StarIcon from "../assets/Icon/star-icon.svg?react";

import Calendar from "./Calendar";
import ColorCheckbox from "./ColorCheckbox";

import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import { openTaskModal } from "../store/features/taskModalSlice";
import {
  toggleCalendar,
  fetchCalendars,
  fetchIntegratedCalendars,
  clearIntegratedCalendars,
} from "../store/features/calendarsSlice";
import {
  addSelectedUser,
  removeSelectedUser,
  clearSelectedUsers,
  fetchPeopleEvents,
} from "../store/features/peopleEventsSlice";
import { searchEventParticipants } from "../http/userApi";
import { useEventModal } from "../contexts/EventModalContext";
import {
  ADD_CALENDAR_ROUTE,
  CALENDAR_SETTINGS_ROUTE,
  CREATE_CALENDAR_ROUTE,
  EXPORT_ROUTE,
  SETTINGS_ROUTE,
} from "../utils/consts";

export default function MenuBar({ isOpen: isMenuOpen }) {
  const [inputValue, setInputValue] = useState("");
  const [isOpenOwnCalendars, setIsOpenOwnCalendars] = useState(true);
  const [isOpenOtherCalendars, setIsOpenOtherCalendars] = useState(true);
  const [taskListOpen, setTaskListOpen] = useState("all tasks");
  const [isOpenAddCalendarModal, setIsOpenAddCalendarModal] = useState(false);
  const [isOpenImportExportModal, setIsOpenImportExportModal] = useState(false);
  const [settingsListOpen, setSettingsListOpen] = useState("");
  const [itemsInList, setItemsInList] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchTimerRef = useRef(null);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showModal, openModal } = useEventModal();

  const myCalendars = useAppSelector((state) => state.calendars.myCalendars);
  const otherCalendars = useAppSelector(
    (state) => state.calendars.otherCalendars
  );
  const integratedCalendars = useAppSelector(
    (state) => state.calendars.integratedCalendars
  );
  const googleSyncEnabled = useAppSelector(
    (state) => state.user.googleCalendarSync
  );
  const userId = useAppSelector((state) => state.user.userId);
  const selectedUsers = useAppSelector(
    (state) => state.peopleEvents?.selectedUsers || []
  );

  useEffect(() => {
    if (selectedUsers.length > 0) {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 2);

      dispatch(
        fetchPeopleEvents({
          users: selectedUsers,
          startDate,
          endDate,
        })
      );
    }
  }, [selectedUsers, dispatch]);

  useEffect(() => {
    if (userId) {
      dispatch(fetchCalendars(userId));
      if (googleSyncEnabled) {
        dispatch(fetchIntegratedCalendars());
      } else {
        dispatch(clearIntegratedCalendars());
      }
    }
  }, [userId, googleSyncEnabled, location.pathname, dispatch]);

  const activeView = location.pathname.includes("/tasks")
    ? "tasks"
    : location.pathname.includes(CREATE_CALENDAR_ROUTE)
    ? "settings/create-calendar"
    : location.pathname.includes(ADD_CALENDAR_ROUTE)
    ? "settings/add-calendar"
    : location.pathname.includes(EXPORT_ROUTE)
    ? "settings/export"
    : location.pathname.includes(SETTINGS_ROUTE)
    ? "settings/general"
    : location.pathname.includes("/settings")
    ? "settings"
    : "calendar";

  useEffect(() => {
    if (
      activeView === "settings/create-calendar" ||
      activeView === "settings/add-calendar"
    ) {
      setIsOpenAddCalendarModal(true);
    }
  }, [activeView]);

  const isSettingsView = activeView.startsWith("settings");

  const toggle = () => setIsOpenOwnCalendars((v) => !v);
  const toggleOtherCalendars = () => setIsOpenOtherCalendars((v) => !v);

  const handleToggleCalendar = (calendarId, type) => {
    dispatch(toggleCalendar({ calendarId, type }));
  };

  const handleCreateCalendar = (e) => {
    navigate(CREATE_CALENDAR_ROUTE);
  };

  const handleCreate = (e) => {
    e.stopPropagation();
    openModal(null);
  };

  const handleInputChange = async (event) => {
    const value = event.target.value;
    setInputValue(value);

    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

    if (value.trim().length >= 2) {
      searchTimerRef.current = setTimeout(async () => {
        try {
          const response = await searchEventParticipants(value);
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

  const handleSelectUser = (user) => {
    dispatch(addSelectedUser(user));
    setInputValue("");
    setSearchResults([]);
    setShowSearchDropdown(false);
  };

  const handleRemoveUser = (userId) => {
    dispatch(removeSelectedUser(userId));
  };

  const handleClearAll = () => {
    dispatch(clearSelectedUsers());
  };

  return (
    <>
      <div
        className={`fixed top-16 left-0 bottom-0 w-60 pl-6 pt-6 pr-2 z-30 transform transition-transform overflow-y-auto duration-300 ease-in-out ${
          isSettingsView ? "bg-[#131314]" : "bg-(--color-background-alt)"
        } ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {activeView === "calendar" && (
          <>
            <div className="mt-16">
              <Calendar />
            </div>
            <div className="mt-2">
              {/* Selected users list */}
              {selectedUsers.length > 0 && (
                <div className="mb-2 p-2 bg-[#282a2c] rounded-lg">
                  <div className="flex flex-wrap gap-2">
                    {selectedUsers.map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center gap-2 px-2 py-1 bg-[#3a3c3e] rounded-full text-xs"
                      >
                        <img
                          src={user.photoUrl || "/default-avatar.png"}
                          alt={user.fullName}
                          className="w-5 h-5 rounded-full"
                        />
                        <span className="text-white font-extralight truncate">
                          {user.fullName}
                        </span>
                        <button
                          onClick={() => handleRemoveUser(user._id)}
                          className="p-0.5 hover:bg-[#4a4c4e] rounded-full flex items-center justify-center"
                        >
                          <svg
                            className="w-3 h-3 text-[#a1a2a3]"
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
                    ))}
                  </div>
                </div>
              )}
              {/* Search input and dropdown */}
              <div className="relative">
                <input
                  type="text"
                  className="p-2 pl-4 bg-[#282a2c] outline-none w-full placeholder:text-(--color-text-primary) placeholder:text-sm placeholder:font-extralight placeholder:pl-6 flex items-center text-white font-extralight hover:bg-[#3a3c3e] rounded-lg"
                  placeholder="Search for people"
                  value={inputValue}
                  onChange={handleInputChange}
                  onBlur={() =>
                    setTimeout(() => setShowSearchDropdown(false), 200)
                  }
                  onFocus={() => {
                    if (searchResults.length > 0) setShowSearchDropdown(true);
                  }}
                />
                {inputValue.length === 0 && (
                  <Users className="w-8 h-8 text-(--color-text-primary) absolute top-1 left-2" />
                )}
                {showSearchDropdown && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#2a2a2a] rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                    {searchResults.map((user) => (
                      <button
                        key={user._id}
                        className="w-full p-2 flex items-center gap-2 hover:bg-[#3a3c3e] text-left"
                        onClick={() => handleSelectUser(user)}
                      >
                        <img
                          src={user.photoUrl || "/default-avatar.png"}
                          alt={user.fullName}
                          className="w-6 h-6 rounded-full"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-white text-sm font-extralight truncate">
                            {user.fullName}
                          </span>
                          <span className="text-[#767877] text-xs truncate">
                            {user.email}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-6">
              <div
                className="flex justify-between items-center w-full hover:bg-[#2b2b2b] p-1 px-3 rounded-xl -ml-2 cursor-pointer"
                onClick={toggle}
              >
                <span className="text-(--color-text-primary) font-extralight">
                  My calendars
                </span>
                <div className="flex gap-2 items-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateCalendar();
                    }}
                    className="hover:bg-[#32373d] p-1 rounded-full flex items-center justify-center"
                  >
                    <PlusIcon className="w-4 h-4 text-(--color-text-primary)" />
                  </button>
                  <Chevron
                    className={`w-4 h-4 text-(--color-text-primary) ${
                      isOpenOwnCalendars ? "-rotate-90" : "rotate-90"
                    }`}
                  />
                </div>
              </div>
              <div
                className={`mt-2 ${isOpenOwnCalendars ? "block" : "hidden"}`}
              >
                {myCalendars
                  .concat(otherCalendars)
                  .filter((c) => !c.systemCalendar)
                  .map((calendar) => (
                    <div key={calendar._id}>
                      <ColorCheckbox
                        label={calendar.title}
                        color={calendar.color}
                        checked={calendar.enabled}
                        id={calendar._id}
                        calendar={calendar}
                        onChange={() =>
                          handleToggleCalendar(calendar._id, "my")
                        }
                      />
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-6">
              <button
                className="flex justify-between items-center w-full hover:bg-[#2b2b2b] p-1 px-3 rounded-xl -ml-2"
                onClick={toggleOtherCalendars}
              >
                <span className="text-(--color-text-primary) font-extralight">
                  Other calendars
                </span>
                <Chevron
                  className={`w-4 h-4 text-(--color-text-primary) ${
                    isOpenOtherCalendars ? "-rotate-90" : "rotate-90"
                  }`}
                />
              </button>
              <div
                className={`mt-2 ${isOpenOtherCalendars ? "block" : "hidden"}`}
              >
                {otherCalendars.concat(integratedCalendars).map((calendar) => (
                  <div key={calendar._id}>
                    <ColorCheckbox
                      label={calendar.title}
                      color={calendar.color}
                      checked={calendar.enabled}
                      id={calendar._id}
                      calendar={calendar}
                      onChange={() =>
                        handleToggleCalendar(
                          calendar._id,
                          calendar.source ? "integrated" : "other"
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {activeView === "tasks" && (
          <>
            <button
              className={`mt-1 px-5 py-4 rounded-2xl z-30 transition-colors flex items-center shadow-lg ${
                showModal
                  ? "text-gray-400 bg-[#2a2a2a] cursor-not-allowed"
                  : "text-white bg-[#37393b] hover:bg-[#4b4d4f]"
              }`}
              onClick={handleCreate}
              disabled={showModal}
            >
              <div className="flex items-center">
                <PlusIcon className="w-6 h-6" />
                {isMenuOpen && (
                  <>
                    <span className="ml-3">Create</span>
                    <Chevron className="w-4 h-4 ml-1 text-white rotate-90" />
                  </>
                )}
              </div>
            </button>
            <div className="mt-6 flex flex-col gap-1">
              <button
                className={`flex items-center gap-2 text-white font-extralight p-1 px-3 rounded-2xl w-full  ${
                  taskListOpen === "all tasks"
                    ? "bg-[#184a77]"
                    : "hover:bg-[#2b2b2b]"
                }`}
                onClick={() => setTaskListOpen("all tasks")}
              >
                <img src={TaskIconV2} alt="Task icon" className="w-5 h-5" />
                <span>All tasks</span>
              </button>
              <button
                className={`flex gap-2 text-white font-extralight p-1 px-3 rounded-2xl w-full  ${
                  taskListOpen === "marked"
                    ? "bg-[#184a77]"
                    : "hover:bg-[#2b2b2b]"
                }`}
                onClick={() => setTaskListOpen("marked")}
              >
                <StarIcon className="w-5 h-5 text-[#C3C3C3]" />
                <span>Marked</span>
              </button>
            </div>
          </>
        )}
      </div>
      {activeView === "calendar" && (
        <button
          className={`fixed top-23 left-5 px-5 py-4 rounded-2xl z-30 transition-colors flex items-center shadow-lg ${
            showModal
              ? "text-gray-400 bg-[#2a2a2a] cursor-not-allowed"
              : "text-white bg-[#37393b] hover:bg-[#4b4d4f]"
          }`}
          onClick={handleCreate}
          disabled={showModal}
        >
          <div className="flex items-center">
            <PlusIcon className="w-6 h-6" />
            {isMenuOpen && <span className="ml-3">Create</span>}
          </div>
        </button>
      )}
      {isSettingsView && (
        <div className="fixed top-23 left-0 z-30 w-60 pl-6 pr-2">
          <div className="flex flex-col mt-3 -ml-6">
            <button
              className={`flex items-center  p-2 pr-3 pl-6 rounded-r-full w-full ${
                activeView === "settings/general"
                  ? "bg-[#2242a0]"
                  : "hover:bg-[#2b2b2b]"
              }`}
              onClick={() => {
                navigate(SETTINGS_ROUTE);
              }}
            >
              <span className="text-(--color-text-primary) font-extralight">
                General
              </span>
            </button>
            <button
              className={`flex justify-between gap-6 items-center  p-2 pr-3 pl-6 rounded-r-full w-full ${
                activeView === "settings/create-calendar" ||
                activeView === "settings/add-calendar"
                  ? "bg-[#2242a0]"
                  : "hover:bg-[#2b2b2b]"
              }`}
              onClick={() => {
                if (isOpenAddCalendarModal) {
                  setIsOpenAddCalendarModal(false);
                  setSettingsListOpen("");
                } else {
                  setIsOpenAddCalendarModal(true);
                  setSettingsListOpen("add calendar");
                }
              }}
            >
              <span className="text-(--color-text-primary) font-extralight">
                Add a calendar
              </span>
              <Chevron
                className={`w-4 h-4 text-white transition-all  ${
                  isOpenAddCalendarModal ? "rotate-90" : "-rotate-90"
                }`}
              />
            </button>
            <div
              className={`flex flex-col transition-all duration-300 overflow-hidden ${
                isOpenAddCalendarModal
                  ? "max-h-40 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <button
                className="hover:bg-[#2b2b2b] p-2 pr-3  rounded-r-full w-full flex cursor-pointer items-stretch relative"
                onClick={() => {
                  setIsOpenImportExportModal(false);
                  navigate(CREATE_CALENDAR_ROUTE);
                }}
              >
                <div className="border-l-2 ml-3 -my-2 border-[#383a3a]" />
                {activeView === "settings/create-calendar" && (
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 h-5 border-l-2 border-[#a3afc3]" />
                )}
                <span
                  className={`ml-4  font-extralight ${
                    activeView === "settings/create-calendar"
                      ? "text-[#b4c2d7]"
                      : "text-(--color-text-primary)"
                  }`}
                >
                  Create a calendar
                </span>
              </button>
              <button
                className="hover:bg-[#2b2b2b] p-2 pr-3  rounded-r-full w-full flex cursor-pointer items-stretch relative"
                onClick={() => {
                  setIsOpenImportExportModal(false);
                  navigate(ADD_CALENDAR_ROUTE);
                }}
              >
                <div className="border-l-2 ml-3 -mt-2 -mb-1 border-[#383a3a]" />
                {activeView === "settings/add-calendar" && (
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 h-5 border-l-2 border-[#a3afc3]" />
                )}
                <span
                  className={`ml-4  font-extralight text-nowrap ${
                    activeView === "settings/add-calendar"
                      ? "text-[#b4c2d7]"
                      : "text-(--color-text-primary)"
                  }`}
                >
                  Subscribe to the calendar
                </span>
              </button>
            </div>
          </div>
          <div className="flex flex-col -ml-6">
            <button
              className={`flex justify-between gap-6 items-center  p-2 pr-3 pl-6 rounded-r-full w-full ${
                activeView === "settings/export" ||
                activeView === "settings/import"
                  ? "bg-[#2242a0]"
                  : "hover:bg-[#2b2b2b]"
              }`}
              onClick={() => {
                navigate(EXPORT_ROUTE);
                if (isOpenImportExportModal) {
                  setIsOpenImportExportModal(false);
                  setSettingsListOpen("");
                } else {
                  setIsOpenImportExportModal(true);
                  setSettingsListOpen("import and export");
                }
              }}
            >
              <span className="text-(--color-text-primary) font-extralight">
                Import and export
              </span>
              <Chevron
                className={`w-4 h-4 text-white transition-all  ${
                  isOpenImportExportModal ? "rotate-90" : "-rotate-90"
                }`}
              />
            </button>
            <div
              className={`flex flex-col transition-all duration-300 overflow-hidden ${
                isOpenImportExportModal
                  ? "max-h-40 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              {isOpenImportExportModal && (
                <>
                  <button
                    className="hover:bg-[#2b2b2b] p-2 pr-3 rounded-r-full w-full flex cursor-pointer items-stretch relative"
                    onClick={() => {
                      setItemsInList("import");
                    }}
                  >
                    <div className="border-l-2 ml-3 -my-2 border-[#383a3a]" />
                    {itemsInList === "import" && (
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 h-5 border-l-2 border-[#a3afc3]" />
                    )}
                    <span
                      className={`ml-4  font-extralight ${
                        itemsInList === "import"
                          ? "text-[#b4c2d7]"
                          : "text-(--color-text-primary)"
                      }`}
                    >
                      Import
                    </span>
                  </button>
                  <button
                    className="hover:bg-[#2b2b2b] p-2 pr-3  rounded-r-full w-full flex cursor-pointer items-stretch relative"
                    onClick={() => {
                      setItemsInList("export");
                    }}
                  >
                    <div className="border-l-2 ml-3 -mt-2 -mb-1 border-[#383a3a]" />
                    {itemsInList === "export" && (
                      <div className="absolute left-5 top-1/2 -translate-y-1/2 h-5 border-l-2 border-[#a3afc3]" />
                    )}
                    <span
                      className={`ml-4  font-extralight text-nowrap ${
                        itemsInList === "export"
                          ? "text-[#b4c2d7]"
                          : "text-(--color-text-primary)"
                      }`}
                    >
                      Export
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="mt-6">
            <span className="text-(--color-text-primary) font-semibold text-sm">
              My calendar settings
            </span>

            <div className="flex flex-col mt-3 -ml-6">
              {myCalendars
                .concat(otherCalendars)
                .filter((c) => !c.systemCalendar)
                .map((calendar) => (
                  <button
                    key={calendar?._id}
                    className={`flex items-center gap-3 p-2 pr-3 pl-8 rounded-r-full w-full ${
                      location.pathname ===
                      `${CALENDAR_SETTINGS_ROUTE}/${calendar?._id}`
                        ? "bg-[#2242a0]"
                        : "hover:bg-[#2b2b2b]"
                    }`}
                    onClick={() => {
                      navigate(`${CALENDAR_SETTINGS_ROUTE}/${calendar?._id}`);
                    }}
                  >
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: calendar?.color }}
                    />
                    <span className="text-(--color-text-primary) font-extralight">
                      {calendar?.title}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
