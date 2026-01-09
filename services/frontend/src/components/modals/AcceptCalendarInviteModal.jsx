import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { isSuccessResponse } from "../../http/index.js";
import { useSelector } from "react-redux";
import { acceptEventInvitation } from "../../http/eventApi.js";
import { getInvitedEvent } from "../../http/eventApi.js";

import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import { CALENDAR_ROUTE } from "../../utils/consts.js";

export default function AcceptCalendarInviteModal() {
  const [selectedCalendar, setSelectedCalendar] = useState("");
  const [title, setTitle] = useState("Loading...");
  const [description, setDescription] = useState("Loading...");
  const [isFocused, setIsFocused] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedCalendarName, setSelectedCalendarName] = useState("");

  const allCalendars = useSelector((state) => [
    ...state.calendars.myCalendars,
    ...state.calendars.otherCalendars,
  ]);
  const navigate = useNavigate();
  const location = useLocation();

  const handleCalendarSelect = (calendar) => {
    setSelectedCalendar(calendar._id);
    setSelectedCalendarName(calendar.title);
    setIsDropdownOpen(false);
    setIsFocused(false);
  };

  useEffect(() => {
    const eventId = location.pathname.split("/")[2];

    async function fetchEvent() {
      const eventData = await getInvitedEvent(eventId);
      setTitle(eventData.data.title);
      setDescription(eventData.data.description);
    }

    fetchEvent();
  }, [location.pathname]);

  const acceptInvitation = async () => {
    try {
      const eventId = location.pathname.split("/")[2];
      const result = await acceptEventInvitation(eventId, selectedCalendar);
      if (isSuccessResponse(result)) {
        navigate(CALENDAR_ROUTE);
      }
    } catch (e) {
      console.error("Error accepting invitation:", e);
    }
  };

  useEffect(() => {
    if (allCalendars.length > 0 && !selectedCalendar) {
      const firstCalendar = allCalendars[0];
      setSelectedCalendar(firstCalendar._id);
      setSelectedCalendarName(firstCalendar.title);
    }
  }, [allCalendars, selectedCalendar]);

  const dropdownRef = useRef(null);

  const handleInputFocus = () => {
    setIsFocused(true);
    setIsDropdownOpen(true);
  };

  const handleInputClick = () => {
    setIsFocused(true);
    setIsDropdownOpen(true);
  };

  const handleClose = () => {
    navigate(CALENDAR_ROUTE);
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 "
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div
          className="bg-[#1e1f20] rounded-3xl p-4 sm:p-6 pt-2 pr-4 max-w-md w-full mx-4 shadow-2xl"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-end items-center">
            <button
              className="hover:bg-[#2a2a2a] transition-colors p-1 rounded-full"
              onClick={handleClose}
            >
              <PlusIcon className="w-6 h-6 text-(--color-text-primary) rotate-45 cursor-pointer " />
            </button>
          </div>
          <h2 className="text-[#a7a9a8] font-extralight text-xl mb-2">
            You are invited to {title}
          </h2>
          <div className="text-[#a7a9a8] font-extralight text-sm space-y-2">
            {description && description !== "Loading..." && (
              <div>
                <span className="text-gray-500">Description:</span>{" "}
                {description}
              </div>
            )}
          </div>
          <span className="text-sm font-extralight text-[#a7a9a8]">
            Choose a calendar:
          </span>
          <div className="relative" ref={dropdownRef}>
            <input
              type="text"
              name="calendar"
              id="calendar"
              className="peer outline-0 px-2 pl-4 pb-1 pt-5 w-full transition-all duration-200 rounded-sm text-white bg-[#282a2c] cursor-pointer focus:border-b-3 focus:border-[#a8c7fa]"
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
                {allCalendars
                  .filter((c) => !c.systemCalendar)
                  .map((calendar) => (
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
          <div className="flex gap-3 mt-6">
            <button
              className="flex-1 px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium"
              onClick={acceptInvitation}
            >
              Accept
            </button>
            <button
              className="flex-1 px-6 py-2 text-sm bg-[#2a2a2a] text-[#a7a9a8] rounded-lg hover:bg-[#3a3a3a] transition-colors font-medium"
              onClick={handleClose}
            >
              Decline
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
