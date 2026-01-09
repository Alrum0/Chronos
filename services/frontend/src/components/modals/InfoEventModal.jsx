import { useState } from "react";
import { useDrag } from "@use-gesture/react";
import { useSelector } from "react-redux";
import { useNotification } from "../../contexts/NotificationContext";
import { isSuccessResponse } from "../../http";
import { setEventAttendance } from "../../http/eventApi";

import UsersIcon from "../../assets/Icon/users-icon.svg?react";
import LinksIcon from "../../assets/Icon/links-icon.svg?react";
import CheckIcon from "../../assets/Icon/check-icon.svg?react";
import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import QuestionIcon from "../../assets/Icon/question-icon.svg?react";

export default function InfoEventModal({
  event,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onLeave,
  onAttendanceUpdate,
}) {
  const [modalPosition, setModalPosition] = useState({
    x: window.innerWidth / 2 - 200,
    y: window.innerHeight / 4,
  });

  const userId = useSelector((state) => state.user.userId);
  const myAttend = event?.users?.find((u) => u._id === userId)?.attend;

  const { showNotification } = useNotification();

  const updateAttendance = async (status) => {
    try {
      const occurrenceDate = event?.occurrenceDate || null;
      const response = await setEventAttendance(
        event._id,
        status,
        occurrenceDate
      );

      if (isSuccessResponse(response)) {
        if (onAttendanceUpdate) {
          onAttendanceUpdate(event._id, userId, status, occurrenceDate);
        }
        onClose();
      }
    } catch (error) {
      console.error("Failed to update attendance:", error);
      showNotification("Failed to update attendance status.");
    }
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

  if (!isOpen || !event) return null;

  const formatEventDate = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const dayName = dayNames[start.getDay()];
    const day = start.getDate();
    const month = monthNames[start.getMonth()];

    const startTime = start.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const endTime = end.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return `${dayName}, ${day} ${month} · ${startTime}–${endTime}`;
  };

  const [copied, setCopied] = useState(false);

  const copyInviteLink = () => {
    navigator.clipboard.writeText(event.inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div
      className="fixed z-50"
      style={
        window.innerWidth >= 768
          ? {
              left: `${modalPosition.x}px`,
              top: `${modalPosition.y}px`,
            }
          : {
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "1rem",
            }
      }
      onClick={onClose}
    >
      <div
        className="relative bg-[#1e1f20] rounded-3xl shadow-2xl w-full max-w-md md:w-[500px] md:max-w-none text-[#e8eaed] max-h-[90vh] overflow-y-auto"
        style={
          window.innerWidth >= 768
            ? {
                position: "fixed",
                left: `${modalPosition.x}px`,
                top: `${modalPosition.y}px`,
              }
            : {}
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div
          {...bindDrag()}
          className="flex items-center justify-between px-4 py-3 cursor-move border-b border-[#3c4043]"
        >
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            {/* Edit button - hide for people events and Google events */}
            {!event.isPeopleEvent && !event.googleApiData && (
              <button
                onClick={() => {
                  if (onEdit) {
                    onEdit(event);
                  }
                  onClose();
                }}
                className="p-2 hover:bg-[#3a3c3e] rounded-full transition-colors"
              >
                <svg
                  className="w-5 h-5p-2 hover:bg-[#3a3c3e] rounded-full transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                  />
                </svg>
              </button>
            )}
            {/* Delete button - only for organizers, hide for people events and Google events */}
            {event.role === "organizer" &&
              !event.isPeopleEvent &&
              !event.googleApiData && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(event);
                    onClose();
                  }}
                  className="p-2 hover:bg-[#3a3c3e] rounded-full transition-colors"
                  title="Delete event"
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
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            {/* Leave button - for non-organizers, hide for people events and Google events */}
            {event.role &&
              event.role !== "organizer" &&
              !event.isPeopleEvent &&
              !event.googleApiData && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onLeave(event);
                    onClose();
                  }}
                  className="p-2 hover:bg-[#3a3c3e] rounded-full transition-colors"
                  title="Leave event"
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
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                </button>
              )}
            {/* More options button */}
            <button className="p-2 hover:bg-[#3a3c3e] rounded-full transition-colors">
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
                  d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                />
              </svg>
            </button>
            {/* Close button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-[#3a3c3e] rounded-full transition-colors"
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

        <div className={`p-6 ${event.users?.length > 1 ? "pb-0" : ""}`}>
          <div className="flex ml-1 items-center gap-3 mb-4">
            <div
              className="w-3 h-3 rounded-sm shrink-0"
              style={{ backgroundColor: event.color || "#a8c7fa" }}
            />
            <h2 className="text-xl font-normal text-[#e8eaed]">
              {event.title || "Untitled Event"}
            </h2>
          </div>

          <div className="mt-5">
            {event.meetingLink && (
              <div className="flex items-center gap-3 mb-4">
                <LinksIcon className="w-5 h-5 mt-0.5 transition-colors" />
                <div className="text-sm text-white font-extralight">
                  <a
                    href={event.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {event.meetingLink}
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="mt-1 -ml-1 mb-4">
            {event.users && event.users.length > 1 && (
              <>
                <div className="flex items-center gap-3">
                  <UsersIcon className="w-7 h-7 shrink-0" />
                  <div className="flex flex-col">
                    <div className="text-[#e8eaed] font-extralight">
                      {event.users?.length} guests
                    </div>
                  </div>
                </div>
                <div className="flex flex-col ml-10">
                  {event.users.length > 1 &&
                    event.users.slice(0, 10).map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center gap-3 mt-2"
                      >
                        <div className="relative">
                          <img
                            src={user.photoUrl}
                            alt={user.fullName}
                            className="w-7 h-7 rounded-full"
                          />
                          <div
                            className={`absolute bottom-0 -right-1.5 w-3.5 h-3.5 rounded-full ${
                              user.attend === "YES"
                                ? "bg-[#ceead6] border border-[#6b766f]"
                                : user.attend === "NO"
                                ? "bg-[#fbd3ce] border border-[#6b766f]"
                                : user.attend === "MAYBE"
                                ? "bg-[#e8eaed] border border-[#6b766f]"
                                : ""
                            }`}
                          >
                            {user.attend === "YES" && (
                              <CheckIcon className="w-3 h-3 text-[#3a8f5a] mx-auto" />
                            )}
                            {user.attend === "NO" && (
                              <PlusIcon className="w-3 h-3 text-[#d93025] mx-auto rotate-45" />
                            )}
                            {user.attend === "MAYBE" && (
                              <QuestionIcon className="w-3 h-3 text-[#6e7274] mx-auto" />
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-extralight">
                            {user.fullName}
                          </span>
                          <span className="text-[12px] font-extralight -mt-1">
                            {user.email}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 mb-4">
            <svg
              className="w-5 h-5 mt-0.5 shrink-0"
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
            <div className="text-sm text-[#e8eaed] font-extralight">
              {event.fullDay ? (
                <div>All day</div>
              ) : (
                formatEventDate(
                  event.startDate || event.startDate,
                  event.endDate || event.startDate
                )
              )}
            </div>
          </div>

          {/* Reminder */}
          {event.reminder && (
            <div className="flex items-start gap-3 mb-4">
              <svg
                className="w-5 h-5 mt-0.5 shrink-0"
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
              <div className="text-sm text-[#e8eaed] font-extralight">
                In {event.reminder} minutes
              </div>
            </div>
          )}

          {!event.isPeopleEvent && !event.ownerName && (
            <div className="flex items-center gap-3">
              <svg
                className="w-5 h-5 mt-0.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <div className="text-sm text-[#e8eaed] font-extralight">
                {event.calendarName || "My Calendar"}
                {event.isPeopleEvent && (
                  <span className="ml-2 text-xs text-[#9aa0a6] italic">
                    (viewing {event.calendarTitle || "their calendar"})
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Show owner info for people events */}
          {event.isPeopleEvent && event.ownerName && (
            <div className="flex items-center gap-3 mt-4">
              <svg
                className="w-5 h-5 mt-0.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <div className="text-sm text-[#e8eaed] font-extralight">
                From: <span className="text-[#a8c7fa]">{event.ownerName}</span>
                {event.ownerEmail && (
                  <span className="ml-1 text-xs text-[#9aa0a6]">
                    ({event.ownerEmail})
                  </span>
                )}
              </div>
            </div>
          )}

          {event.description && (
            <div className="mt-4 pt-4 border-t  border-[#3c4043]">
              <p className="text-sm text-[#9aa0a6]">{event.description}</p>
            </div>
          )}
          {event.inviteLink && !event.isPeopleEvent && (
            <div className="mt-4 pt-4 border-t border-[#3c4043]">
              <div className="text-sm text-[#e8eaed] font-extralight mb-2">
                Invite Link
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 flex items-center gap-2 bg-[#282a2c] rounded-lg px-3 py-2 overflow-hidden">
                  <LinksIcon className="w-4 h-4 text-[#9aa0a6] shrink-0" />
                  <span className="text-sm text-[#9aa0a6] truncate">
                    {event.inviteLink}
                  </span>
                </div>
                <button
                  className={`flex items-center gap-2 px-4 py-2 text-sm rounded-lg transition-all font-medium ${
                    copied
                      ? "bg-[#1e7e34] text-white"
                      : "bg-[#a8c7fa] text-[#1e1f20] hover:bg-[#93b8f5]"
                  }`}
                  onClick={copyInviteLink}
                >
                  {copied ? (
                    <>
                      <CheckIcon className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <LinksIcon className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
          {event.users?.length > 1 && !event.googleApiData && (
            <div className="flex justify-between text-(--color-text-primary) mt-6 items-center font-extralight bg-[#282a2c] pb-3 -mx-6 rounded-b-3xl pt-2 px-6">
              <span className="text-sm">Will you come?</span>
              <div className="flex gap-2">
                <button
                  onClick={() => updateAttendance("YES")}
                  className={`text-sm px-4 py-1 rounded-full  transition-colors ${
                    myAttend === "YES"
                      ? "bg-[#184a77]"
                      : "border border-[#383a3b] hover:bg-[#3a3c3e]"
                  }`}
                >
                  Yes
                </button>
                <button
                  onClick={() => updateAttendance("NO")}
                  className={`text-sm border border-[#383a3b] px-4 py-1 rounded-full hover:bg-[#3a3c3e] transition-colors ${
                    myAttend === "NO"
                      ? "bg-[#184a77]"
                      : "border border-[#383a3b] hover:bg-[#3a3c3e]"
                  }`}
                >
                  No
                </button>
                <button
                  onClick={() => updateAttendance("MAYBE")}
                  className={`text-sm border border-[#383a3b] px-4 py-1 rounded-full hover:bg-[#3a3c3e] transition-colors ${
                    myAttend === "MAYBE"
                      ? "bg-[#184a77]"
                      : "border border-[#383a3b] hover:bg-[#3a3c3e]"
                  }`}
                >
                  Maybe
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
