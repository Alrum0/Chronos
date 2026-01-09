import { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CALENDAR_SETTINGS_ROUTE } from "../../utils/consts";
import { NavLink } from "react-router-dom";
import { useNotification } from "../../contexts/NotificationContext";
import { isSuccessResponse } from "../../http";
import { colors } from "../../utils/colors";
import { useDispatch } from "react-redux";
import { updateCalendarAsync } from "../../store/features/calendarsSlice";

export default function EditCalendarsModal({
  isOpen,
  onClose,
  buttonRef,
  calendar,
  id,
}) {
  const modalRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const { showNotification } = useNotification();
  const dispatch = useDispatch();

  const handleColorChange = async (color) => {
    try {
      const response = await dispatch(
        updateCalendarAsync({
          calendarId: id,
          source: calendar.source,
          updates: { color },
        })
      ).unwrap();
      if (isSuccessResponse(response)) {
        showNotification("Calendar color updated successfully", "success");
      }
    } catch (error) {
      showNotification("Failed to update calendar color", "error");
    }
  };

  useEffect(() => {
    if (!isOpen || !buttonRef?.current) return;

    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setCoords({ top: 0, left: 0 });
    } else {
      const rect = buttonRef.current.getBoundingClientRect();
      setCoords({
        top: rect.top - 70,
        left: rect.right - 20,
      });
    }
  }, [isOpen, buttonRef]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        onClose();
      }
    };

    setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isMobile = window.innerWidth < 768;

  const modalContent = (
    <>
      <div className="fixed inset-0 z-50" onClick={onClose} />
      <div
        ref={modalRef}
        className={`fixed z-60 bg-[#1e1f20] shadow-lg rounded-md w-full max-w-xs md:w-45 ${
          isMobile ? "inset-0 flex items-center justify-center p-4" : ""
        }`}
        style={
          isMobile
            ? {}
            : {
                top: coords.top,
                left: coords.left,
              }
        }
      >
        <div className="bg-[#1e1f20] rounded-md w-full">
          <div className="flex flex-col">
            <NavLink
              to={`${CALENDAR_SETTINGS_ROUTE}/${id}`}
              className="px-4 py-3 hover:bg-[#2e2f30] text-(--color-text-primary) text-sm text-nowrap rounded-md text-center"
            >
              Settings and sharing
            </NavLink>
            <hr className=" text-[#444746] " />
            <div className="grid grid-cols-6 gap-2 p-3">
              {colors.map((color) => (
                <button
                  key={color}
                  className="w-5 h-5 rounded-full"
                  style={{ backgroundColor: color }}
                  onClick={() => handleColorChange(color)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(modalContent, document.body);
}
