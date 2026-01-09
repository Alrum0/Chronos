import MoreHorizontalIcon from "../assets/Icon/more-horizontal-icon.svg?react";
import UsersIcon from "../assets/Icon/users-icon.svg?react";
import { useState, useRef } from "react";
import EditCalendarsModal from "./modals/EditCalendarsModal";

export default function ColorCheckbox({
  label,
  color,
  checked,
  onChange,
  calendar,
  id,
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const buttonRef = useRef(null);
  return (
    <>
      <label className="flex items-center justify-between cursor-pointer hover:bg-[#2b2b2b] px-2 py-1 rounded-full group">
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className="hidden"
          />

          <div
            className="w-5 h-5 rounded-sm border-2 flex items-center justify-center mr-2 transition shrink-0"
            style={{
              borderColor: color,
              backgroundColor: checked ? color : "transparent",
            }}
          >
            {checked && (
              <svg
                className="w-5 h-5 text-black"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </div>

          <span className="text-(--color-text-primary) font-extralight ml-1 text-sm flex items-center gap-1">
            {label}
            {calendar?.workspace && (
              <UsersIcon
                className="w-3.5 h-3.5 text-[#a8c7fa] ml-0.5"
                title="Workspace calendar"
              />
            )}
          </span>
        </div>
        <button ref={buttonRef}>
          <MoreHorizontalIcon
            className="w-5 h-5 text-(--color-text-primary) opacity-0 group-hover:opacity-100 transition-opacity duration-200 rotate-90"
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen(!isMenuOpen);
            }}
          />
        </button>
      </label>
      <EditCalendarsModal
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        buttonRef={buttonRef}
        calendar={calendar}
        id={id}
      />
    </>
  );
}
