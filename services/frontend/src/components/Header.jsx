import MenuIcon from "../assets/Icon/menu-icon.svg?react";
import LogoIcon from "../assets/Icon/Icon.png";
import Chevron from "../assets/Icon/chevron.svg?react";
import SearchIcon from "../assets/Icon/search-icon.svg?react";
import SettingIcon from "../assets/Icon/settings-icon.svg?react";
import CalendarIcon from "../assets/Icon/calendar-icon.svg?react";
import TasksIcon from "../assets/Icon/tasks-icon.svg?react";
import ProfileIcon from "../assets/Icon/User-logo.jpg";
import LeftSm from "../assets/Icon/left-sm.svg?react";

import MenuBar from "./MenuBar";
import ExitModal from "./modals/ExitModal";
import axios from "axios";
import { updateUser } from "../http/userApi";

import { useSelector, useDispatch } from "react-redux";
import { setUser } from "../store/features/userSlice";

import { useMenu } from "../contexts/MenuContext";
import { useAppSelector, useAppDispatch } from "../hooks/reduxHooks";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useNotification } from "../contexts/NotificationContext";
import {
  nextDate,
  prevDate,
  resetToToday,
  setVisibleSpan,
} from "../store/features/calendarSlice";

export default function Header() {
  const { isOpen: isMenuOpen, toggle, setOpen } = useMenu();
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isSpanDropdownOpen, setIsSpanDropdownOpen] = useState(false);
  const reduxDispatch = useDispatch();
  const vivsibleDate = useAppSelector((state) => state.calendar.selectedDate);
  const currentDate = useAppSelector((state) => state.calendar.currentDate);
  const visibleSpan = useAppSelector((state) => state.calendar.visibleSpan);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showNotification } = useNotification();
  const geoRequestedRef = useRef(false);
  const spanDropdownRef = useRef(null);

  const activeView = location.pathname.includes("/tasks")
    ? "tasks"
    : location.pathname.includes("/settings")
    ? "settings"
    : "calendar";

  const user = useSelector((state) => state.user);
  const formattedSpan =
    visibleSpan && visibleSpan.length > 0
      ? visibleSpan.charAt(0).toUpperCase() + visibleSpan.slice(1)
      : "Day";

  useEffect(() => {
    if (activeView === "settings") {
      setOpen(true);
    }
  }, [activeView, setOpen]);

  useEffect(() => {
    if (!user || !user.userId) return;

    if (user.country || geoRequestedRef.current) return;

    if (navigator.geolocation) {
      geoRequestedRef.current = true;

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { data } = await axios.get(
              `https://api.bigdatacloud.net/data/reverse-geocode-client`,
              {
                params: {
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                  localityLanguage: "en",
                },
              }
            );

            if (data && data.countryCode) {
              try {
                await updateUser({ country: data.countryCode });
                reduxDispatch(setUser({ ...user, country: data.countryCode }));
                showNotification(
                  `Location detected: ${data.countryName || data.countryCode}`
                );
              } catch (error) {
                console.error("Failed to update country:", error);
                showNotification(
                  "Location detected but failed to save. Please set it manually in settings."
                );
              }
            }
          } catch (error) {
            showNotification(
              "Error detecting location. You can set it in settings."
            );
          }
        },
        (error) => {
          showNotification(
            "Geolocation access denied. You can set country in settings."
          );
        }
      );
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        spanDropdownRef.current &&
        !spanDropdownRef.current.contains(event.target)
      ) {
        setIsSpanDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSpanChange = (span) => {
    dispatch(setVisibleSpan(span));
    setIsSpanDropdownOpen(false);
  };

  return (
    <>
      <MenuBar isOpen={isMenuOpen} />
      <header
        className={`fixed top-0 left-0 right-0 z-50 h-16 px-3 sm:px-4 md:pr-6 ${
          activeView === "settings"
            ? "bg-[#131314] border-[#383a39] border-b"
            : "bg-(--color-background-alt)"
        }`}
      >
        <div className="h-16 flex items-center justify-between">
          {activeView === "settings" ? (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                <button
                  className="w-10 h-10 sm:w-13 sm:h-13 flex items-center justify-center rounded-full hover:bg-[#2b2b2b] transition-colors cursor-pointer shrink-0"
                  onClick={() => navigate("/calendar")}
                >
                  <LeftSm className="w-5 h-5 sm:w-6 sm:h-6 text-(--color-text-primary)" />
                </button>
                <span className="text-white font-medium text-lg sm:text-xl md:text-2xl truncate">
                  Settings
                </span>
              </div>
              <button
                className="flex items-center shrink-0"
                onClick={() => setIsExitModalOpen(true)}
              >
                <div className="flex items-center">
                  <div
                    className="cursor-pointer 
                    border-t border-t-red-500
                    border-r border-r-green-500
                    border-b border-b-blue-500
                    border-l border-l-yellow-500 rounded-full p-0.5"
                  >
                    <img
                      src={user.photoUrl || ProfileIcon}
                      alt="Logo pofile"
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0"
                    />
                  </div>
                </div>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center overflow-hidden">
                <button
                  className="w-10 h-10 sm:w-13 sm:h-13 flex items-center justify-center rounded-full hover:bg-[#2b2b2b] transition-colors cursor-pointer"
                  onClick={toggle}
                >
                  <MenuIcon className="w-6 h-5 sm:w-8 sm:h-6" />
                </button>
                <div className="w-10 h-10 sm:w-13 sm:h-13 hidden sm:block">
                  <img src={LogoIcon} alt="Logo" className="" />
                </div>
                <span className="text-lg sm:text-[26px] text-white hidden sm:inline">
                  Chronos
                </span>
                {activeView === "calendar" && (
                  <>
                    <button
                      className="ml-2 sm:ml-12 text-[#cccccc] border border-[#717372] rounded-full px-3 py-1.5 sm:px-6 sm:py-2 hover:bg-[#2b2b2b] transition-colors text-sm sm:text-base hidden lg:block"
                      onClick={() => dispatch(resetToToday())}
                    >
                      Today
                    </button>
                    <div className="ml-2 lg:ml-8 flex items-center">
                      <button
                        className="rounded-full hover:bg-[#2b2b2b] transition-colors cursor-pointer w-7 h-7 flex items-center justify-center"
                        onClick={() => dispatch(prevDate())}
                      >
                        <Chevron className="inline w-5 h-5 sm:w-6 sm:h-6 rotate-180 text-(--color-text-primary)" />
                      </button>
                      <button
                        className="ml-1 sm:ml-2 rounded-full hover:bg-[#2b2b2b] transition-colors cursor-pointer w-7 h-7 flex items-center justify-center"
                        onClick={() => dispatch(nextDate())}
                      >
                        <Chevron className="inline w-5 h-5 sm:w-6 sm:h-6 text-(--color-text-primary)" />
                      </button>
                      <span className="ml-2 sm:ml-8 text-sm sm:text-2xl text-(--color-text-primary) hidden md:inline">
                        {vivsibleDate
                          ? new Date(vivsibleDate).toLocaleString("en-US", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })
                          : currentDate
                          ? new Date(currentDate).toLocaleString("en-US", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })
                          : ""}
                      </span>
                      <span className="ml-2 text-xs sm:text-sm text-(--color-text-primary) md:hidden">
                        {vivsibleDate
                          ? new Date(vivsibleDate).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                            })
                          : currentDate
                          ? new Date(currentDate).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                            })
                          : ""}
                      </span>
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                {activeView === "calendar" && (
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button className="hidden xl:block" aria-label="Search">
                      <SearchIcon className="w-10 h-10 text-(--color-text-primary) hover:bg-[#2b2b2b] rounded-full p-1 cursor-pointer" />
                    </button>
                    <button
                      className="flex items-center justify-center"
                      onClick={() => navigate("/settings/general")}
                      aria-label="Open settings"
                    >
                      <SettingIcon className="w-10 h-10 text-(--color-text-primary) hover:bg-[#2b2b2b] rounded-full p-1 cursor-pointer" />
                    </button>
                    <div ref={spanDropdownRef} className="relative">
                      <button
                        className="text-(--color-text-primary) border border-[#717372] rounded-full px-3 sm:px-4 md:px-5 py-1 sm:py-1.5 md:py-2 hover:bg-[#2b2b2b] transition-colors flex items-center justify-center gap-1 text-xs sm:text-sm md:text-base min-w-[84px] sm:min-w-[110px]"
                        onClick={() =>
                          setIsSpanDropdownOpen(!isSpanDropdownOpen)
                        }
                      >
                        <span>{formattedSpan}</span>
                        <Chevron className="w-3 h-3 md:w-4 md:h-4 text-(--color-text-primary) rotate-90 -mt-0.5" />
                      </button>
                      {isSpanDropdownOpen && (
                        <div className="absolute top-full mt-2 right-0 bg-[#1b1b1b] border border-[#717372] rounded-lg shadow-lg py-2 min-w-[140px] z-50">
                          {["day", "week", "month"].map((span) => (
                            <button
                              key={span}
                              className={`w-full text-left px-4 py-2 hover:bg-[#3a3a3a] transition-colors ${
                                visibleSpan === span
                                  ? "text-[#a8c7fa] bg-[#3a3a3a]"
                                  : "text-(--color-text-primary)"
                              }`}
                              onClick={() => handleSpanChange(span)}
                            >
                              {span.charAt(0).toUpperCase() + span.slice(1)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center">
                  <button
                    className={`border border-[#717372] transition-colors w-full px-2 sm:px-4 py-1.5 h-9 sm:h-10.5 rounded-l-full flex items-center justify-center  ${
                      activeView === "calendar"
                        ? "bg-[#184a77]"
                        : "hover:bg-[#2b2b2b]"
                    }`}
                    onClick={() => navigate("/calendar")}
                  >
                    <CalendarIcon className="inline w-4 h-4 sm:w-5 sm:h-5 text-(--color-text-primary)" />
                  </button>
                  <button
                    className={`border-r border-t border-b border-[#717372] transition-colors w-full h-9 sm:h-10.5 px-2 sm:px-4 py-1.5 rounded-r-full flex items-center justify-center ${
                      activeView === "tasks"
                        ? "bg-[#184a77]"
                        : "hover:bg-[#2b2b2b]"
                    }`}
                    onClick={() => navigate("/tasks")}
                  >
                    <TasksIcon className="inline w-4 h-4 sm:w-5 sm:h-5 text-(--color-text-primary)" />
                  </button>
                </div>
                <button
                  onClick={() => setIsExitModalOpen(true)}
                  className="flex items-center shrink-0"
                >
                  <div className="flex items-center shrink-0">
                    <div
                      className="cursor-pointer 
                    border-t border-t-red-500
                    border-r border-r-green-500
                    border-b border-b-blue-500
                    border-l border-l-yellow-500 rounded-full p-0.5"
                    >
                      <img
                        src={user.photoUrl || ProfileIcon}
                        alt="Logo profile"
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0"
                      />
                    </div>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      <ExitModal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
      />
    </>
  );
}
