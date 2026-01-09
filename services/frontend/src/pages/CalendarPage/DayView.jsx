import { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useNotification } from "../../contexts/NotificationContext";
import { useEventModal } from "../../contexts/EventModalContext";
import { useWebSocket } from "../../contexts/WebSocketContext";
import { EDIT_EVENT_ROUTE } from "../../utils/consts";
import {
  deleteEvent,
  updateEvent,
  getEventById,
  leaveEvent,
} from "../../http/eventApi";
import { isSuccessResponse } from "../../http";
import { useCalendarEvents } from "./hooks/useCalendarEvents";
import { useEventHandlers } from "./hooks/useEventHandlers";
import { generateTimeSlots, SLOT_HEIGHT_PX } from "./utils/timeSlots";
import {
  getCalendarColor,
  getCalendarName,
  assignEventColumns,
} from "./utils/eventUtils";
import EventCard from "./EventCard";
import CreateEventModal from "../../components/modals/CreateEventModal.jsx";
import TasksListModal from "../../components/modals/TasksListModal.jsx";
import InfoEventModal from "../../components/modals/InfoEventModal.jsx";

export default function DayView() {
  const navigate = useNavigate();
  const { showNotification, showReminderNotification } = useNotification();
  const {
    showModal,
    selectedTimeRange: contextTimeRange,
    openModal,
    closeModal,
  } = useEventModal();
  const { selectedDate, currentDate } = useSelector((state) => state.calendar);
  const tasks = useSelector((state) => state.tasks);
  const user = useSelector((state) => state.user);
  const { subscribe, unsubscribe } = useWebSocket();
  const currentDayDate = useMemo(() => new Date(selectedDate), [selectedDate]);
  const startDate = useMemo(() => {
    const d = new Date(currentDayDate);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [currentDayDate]);
  const endDate = useMemo(() => {
    const d = new Date(currentDayDate);
    d.setHours(23, 59, 59, 999);
    return d;
  }, [currentDayDate]);

  const {
    events,
    setEvents,
    integratedEvents,
    setIntegratedEvents,
    peopleEvents,
    allCalendars,
  } = useCalendarEvents(startDate, endDate);

  const fetchedEvents = useRef(false);

  const {
    draggingEvent,
    setDraggingEvent,
    dragOverSlot,
    setDragOverSlot,
    dragStartOffset,
    setDragStartOffset,
    resizingPreview,
    resizingStateRef,
    justResizedRef,
    lastEventClickRef,
    handleCreateEvent,
    handleResizeMouseDown,
  } = useEventHandlers(events, setEvents, allCalendars, closeModal);

  const [selectedDay, setSelectedDay] = useState(null);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);
  const [editingColor, setEditingColor] = useState("#a8c7fa");

  const timeSlots = generateTimeSlots();

  useEffect(() => {
    if (user?.defaultCalendar?.color) {
      setEditingColor(user.defaultCalendar.color);
    }
  }, [user?.defaultCalendar?.color]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const visibleEvents = useMemo(() => {
    if (!resizingPreview) return events;
    return events.map((event) =>
      event._id === resizingPreview._id
        ? {
            ...event,
            startDate: resizingPreview.startDate,
            endDate: resizingPreview.endDate,
          }
        : event
    );
  }, [events, resizingPreview]);

  const handleTimeSlotMouseDown = (timeSlotIndex) => {
    setIsDragging(true);
    setDragStart({ timeSlotIndex });
    setDragEnd({ timeSlotIndex });
  };

  const handleTimeSlotMouseEnter = (timeSlotIndex) => {
    if (isDragging && dragStart) {
      setDragEnd({ timeSlotIndex });
    }
  };

  const handleTimeSlotMouseUp = () => {
    if (isDragging && dragStart && dragEnd) {
      const startTime = Math.min(
        dragStart.timeSlotIndex,
        dragEnd.timeSlotIndex
      );
      const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);

      const startDate = new Date(currentDayDate);
      const startSlot = timeSlots[startTime];
      startDate.setHours(startSlot.hour, startSlot.minute, 0, 0);

      const endDate = new Date(currentDayDate);
      const endSlot = timeSlots[endTime];
      endDate.setHours(endSlot.hour, endSlot.minute + 15, 0, 0);

      openModal({ start: startDate, end: endDate, dayIndex: 0 });
    }
    setIsDragging(false);
  };

  const handleEventDrop = async () => {
    if (!draggingEvent || !dragOverSlot || dragStartOffset === null) return;

    if (!draggingEvent._id || draggingEvent.source) {
      showNotification(
        draggingEvent.source
          ? "Cannot move integrated events"
          : "Cannot move this event"
      );
      setDraggingEvent(null);
      setDragOverSlot(null);
      setDragStartOffset(null);
      return;
    }

    const { timeSlotIndex } = dragOverSlot;
    const targetSlotIndex = timeSlotIndex - dragStartOffset;
    const slot = timeSlots[Math.max(0, targetSlotIndex)];

    const newStartDate = new Date(currentDayDate);
    newStartDate.setHours(slot.hour, slot.minute, 0, 0);

    const originalStart = new Date(draggingEvent.startDate);
    const originalEnd = new Date(draggingEvent.endDate);
    const duration = originalEnd.getTime() - originalStart.getTime();
    const newEndDate = new Date(newStartDate.getTime() + duration);

    try {
      const response = await updateEvent(draggingEvent._id, {
        startDate: newStartDate.toISOString(),
        endDate: newEndDate.toISOString(),
      });

      if (isSuccessResponse(response)) {
        setEvents((prevEvents) =>
          prevEvents.map((e) =>
            e._id === draggingEvent._id
              ? { ...e, startDate: newStartDate, endDate: newEndDate }
              : e
          )
        );
        showNotification("Event updated successfully!");
      } else {
        showNotification("Failed to update event");
      }
    } catch (error) {
      console.error("Error updating event:", error);
      showNotification(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to update event"
      );
    } finally {
      setDraggingEvent(null);
      setDragOverSlot(null);
      setDragStartOffset(null);
    }
  };

  const getEventsForDayAndTime = (hour, minute) => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (event.fullDay || event.type === "task") return false;
        const calendar = allCalendars.find(
          (cal) => cal._id === event.calendarId
        );
        if (calendar && calendar.enabled === false && !event.isPeopleEvent)
          return false;

        const eventStart = new Date(event.startDate);
        const eventEnd = new Date(event.endDate);
        const slotTime = new Date(currentDayDate);
        slotTime.setHours(hour, minute, 0, 0);
        const nextSlotTime = new Date(slotTime);
        nextSlotTime.setMinutes(nextSlotTime.getMinutes() + 15);

        return (
          (slotTime >= eventStart && slotTime < eventEnd) ||
          (eventStart >= slotTime && eventStart < nextSlotTime)
        );
      });
  };

  const getEventsForDay = () => {
    return tasks.filter((task) => {
      if (!task.startDate) return false;
      const taskDate = new Date(task.startDate);
      return taskDate.toDateString() === currentDayDate.toDateString();
    });
  };

  const getUncompletedTasksForDay = () => {
    return tasks.filter((task) => {
      if (!task.startDate || task.type != "task") return false;
      const taskDate = new Date(task.startDate);
      return (
        taskDate.toDateString() === currentDayDate.toDateString() &&
        !task.completed
      );
    });
  };

  const getAllDayEventsForDay = () => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (!event.fullDay || event.type === "task") return false;
        const calendar = allCalendars.find(
          (cal) => cal._id === event.calendarId
        );
        if (calendar && calendar.enabled === false && !event.isPeopleEvent)
          return false;

        const eventDate = new Date(event.startDate);
        return eventDate.toDateString() === currentDayDate.toDateString();
      });
  };

  const getEventsForSpecificDay = () => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (event.fullDay || event.type === "task") return false;
        const calendar = allCalendars.find(
          (cal) => cal._id === event.calendarId
        );
        if (calendar && calendar.enabled === false && !event.isPeopleEvent)
          return false;

        const eventDate = new Date(event.startDate);
        return eventDate.toDateString() === currentDayDate.toDateString();
      });
  };

  const isTimeSlotSelected = (timeSlotIndex) => {
    if (showModal && contextTimeRange && dragStart && dragEnd) {
      const startTime = Math.min(
        dragStart.timeSlotIndex,
        dragEnd.timeSlotIndex
      );
      const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
      return timeSlotIndex >= startTime && timeSlotIndex <= endTime;
    }

    if (!isDragging || !dragStart || !dragEnd) return false;
    const startTime = Math.min(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    return timeSlotIndex >= startTime && timeSlotIndex <= endTime;
  };

  const isFirstSelectedSlot = (timeSlotIndex) => {
    if ((!isDragging && !showModal) || !dragStart || !dragEnd) return false;
    const startTime = Math.min(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    return timeSlotIndex === startTime;
  };

  const isLastSelectedSlot = (timeSlotIndex) => {
    if ((!isDragging && !showModal) || !dragStart || !dragEnd) return false;
    const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    return timeSlotIndex === endTime;
  };

  const getCurrentTimePosition = () => {
    const now = currentTime;
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const totalMinutesFromMidnight = hours * 60 + minutes;
    return (totalMinutesFromMidnight / 15) * SLOT_HEIGHT_PX;
  };

  const isToday = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayDate = new Date(currentDayDate);
    dayDate.setHours(0, 0, 0, 0);
    return dayDate.getTime() === today.getTime();
  };

  const dayTasks = getUncompletedTasksForDay();
  const allDayEvents = getAllDayEventsForDay();
  const taskCount = dayTasks.length;
  const dayEvents = getEventsForSpecificDay();
  const eventColumns = assignEventColumns(dayEvents);

  useEffect(() => {
    const handleNotification = async (data) => {
      if (data.type === "reminder") {
        showReminderNotification(data.event, data.reminder);
        return;
      }
      if (data.type === "event_deleted" && data.eventId) {
        setEvents((prev) => prev.filter((e) => e._id !== data.eventId));
        setSelectedEvent((prev) => {
          if (prev && prev._id === data.eventId) {
            setShowInfoModal(false);
            return null;
          }
          return prev;
        });
      } else if (data.type === "event_removed" && data.eventId) {
        showNotification(
          `You have been removed from "${data.event?.title || "an event"}"`
        );
        setEvents((prev) => prev.filter((e) => e._id !== data.eventId));
        setSelectedEvent((prev) => {
          if (prev && prev._id === data.eventId) {
            setShowInfoModal(false);
            return null;
          }
          return prev;
        });
      } else if (data.eventId) {
        try {
          const response = await getEventById(data.eventId);
          if (response?.data) {
            const fetchedEvent = response.data;
            const eventColor =
              fetchedEvent.color ||
              getCalendarColor(allCalendars, fetchedEvent.calendarId) ||
              "#a8c7fa";
            const isRecurring =
              fetchedEvent.recurring?.pattern &&
              fetchedEvent.recurring.pattern !== "none";
            if (isRecurring) {
              fetchedEvents.current = false;
              setEvents([]);
            } else {
              setEvents((prev) => {
                const exists = prev.find((e) => e._id === fetchedEvent._id);
                if (exists) {
                  return prev.map((e) =>
                    e._id === fetchedEvent._id ? fetchedEvent : e
                  );
                }
                return [...prev, fetchedEvent];
              });
            }
            setSelectedEvent((prev) => {
              if (prev && prev._id === fetchedEvent._id)
                return {
                  ...fetchedEvent,
                  calendarName: getCalendarName(
                    allCalendars,
                    fetchedEvent.calendarId
                  ),
                  eventColor,
                };
              return prev;
            });
          }
        } catch (e) {
          console.error("Failed to fetch updated event:", e);
        }
      }
    };
    subscribe("calendar-page", handleNotification);
    return () => unsubscribe("calendar-page");
  }, [subscribe, unsubscribe, showNotification, allCalendars]);

  return (
    <div className="w-full h-full bg-[#131314] rounded-3xl p-6 flex flex-col">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-[64px_1fr]">
            {/* Header */}
            <div
              className="sticky top-0 z-20 bg-[#131314] border-b border-[#2a2a2a]"
              style={{ minHeight: "80px", height: "auto" }}
            ></div>

            <div
              className="border-b border-l border-[#2a2a2a] sticky top-0 z-20 bg-[#131314] flex flex-col items-center justify-start py-1"
              style={{
                minHeight: "80px",
                height: "auto",
                maxHeight: "200px",
                overflow: "hidden",
              }}
            >
              <div className="text-xs text-gray-400">
                {currentDayDate.toLocaleDateString("en-US", {
                  weekday: "short",
                })}
              </div>
              <div
                className={`text-lg font-medium ${
                  currentDayDate.toDateString() ===
                  new Date(currentDate).toDateString()
                    ? "text-[#a8c7fa] bg-[#a8c7fa]/20 rounded-full w-7 h-7 flex items-center justify-center"
                    : "text-white"
                }`}
              >
                {currentDayDate.getDate()}
              </div>

              {/* All-day events */}
              <div className="w-full px-1 flex flex-col gap-1 mt-1">
                {allDayEvents.map((event) => {
                  const eventColor =
                    event.color ||
                    getCalendarColor(allCalendars, event.calendarId);
                  return (
                    <button
                      key={`${event._id}-${
                        event.occurrenceDate || event.startDate
                      }`}
                      className="w-full px-2 py-0.5 text-xs rounded transition-colors truncate text-center"
                      style={{
                        backgroundColor: event.isPeopleEvent
                          ? "transparent"
                          : `${eventColor}30`,
                        color: eventColor,
                        border: event.isPeopleEvent
                          ? `1px dashed ${eventColor}`
                          : "none",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent({
                          ...event,
                          color: eventColor,
                          calendarName: getCalendarName(
                            allCalendars,
                            event.calendarId
                          ),
                        });
                        setShowInfoModal(true);
                      }}
                    >
                      {event.title || "No title"}
                    </button>
                  );
                })}
              </div>

              {/* Tasks */}
              {taskCount > 0 && (
                <div className="w-full px-1 flex flex-col gap-1 mt-1">
                  <button
                    className="w-full px-2 py-0.5 bg-[#a8c7fa]/20 hover:bg-[#a8c7fa]/30 text-[#a8c7fa] text-xs rounded transition-colors truncate"
                    onClick={() => {
                      setSelectedDay(currentDayDate);
                      setShowTasksModal(true);
                    }}
                  >
                    {taskCount === 1
                      ? dayTasks[0].title || "No title"
                      : `${taskCount} tasks`}
                  </button>
                </div>
              )}
            </div>

            {/* Time column */}
            <div className="sticky left-0 z-10 bg-[#131314]">
              {timeSlots.map((slot, index) => (
                <div
                  key={slot.key}
                  className={`h-4 flex items-center justify-start pl-2 text-xs text-gray-400 ${
                    slot.minute === 45 ? "border-b border-[#1a1a1a]" : ""
                  } ${index === 0 ? "pt-3" : ""}`}
                >
                  {slot.minute === 0 && (
                    <span className="-translate-y-2">{slot.time}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Day time slots */}
            <div className="border-l border-[#2a2a2a] relative">
              {isToday() && (
                <div
                  className="absolute left-0 right-0 z-10 pointer-events-none"
                  style={{ top: `${getCurrentTimePosition()}px` }}
                >
                  <div className="absolute -left-1.5 -top-[5px] w-3 h-3 bg-red-500 rounded-full" />
                  <div className="w-full h-0.5 bg-red-500" />
                </div>
              )}

              {timeSlots.map((slot, timeSlotIndex) => {
                const isSelected = isTimeSlotSelected(timeSlotIndex);
                const isFirst = isFirstSelectedSlot(timeSlotIndex);
                const isLast = isLastSelectedSlot(timeSlotIndex);
                const eventsInSlot = getEventsForDayAndTime(
                  slot.hour,
                  slot.minute
                );

                return (
                  <div
                    key={`${slot.key}`}
                    className={`h-4 cursor-pointer transition-colors relative ${
                      isSelected
                        ? ""
                        : `hover:bg-[#1a1a1a] ${
                            slot.minute === 45
                              ? "border-b border-[#1a1a1a]"
                              : ""
                          }`
                    } ${isFirst ? "rounded-t-lg" : ""} ${
                      isLast ? "rounded-b-lg" : ""
                    }`}
                    style={{
                      backgroundColor: isSelected
                        ? `${editingColor}30`
                        : dragOverSlot?.timeSlotIndex === timeSlotIndex &&
                          draggingEvent
                        ? "#a8c7fa20"
                        : undefined,
                    }}
                    onMouseDown={() => handleTimeSlotMouseDown(timeSlotIndex)}
                    onMouseEnter={() => handleTimeSlotMouseEnter(timeSlotIndex)}
                    onMouseUp={handleTimeSlotMouseUp}
                    onDragOver={(e) => {
                      if (draggingEvent) {
                        e.preventDefault();
                        setDragOverSlot({ timeSlotIndex });
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleEventDrop();
                    }}
                  >
                    {/* Preview події при перетягуванні */}
                    {draggingEvent &&
                      dragOverSlot !== null &&
                      dragStartOffset !== null &&
                      timeSlotIndex ===
                        dragOverSlot.timeSlotIndex - dragStartOffset && (
                        <>
                          {(() => {
                            const originalStart = new Date(
                              draggingEvent.startDate
                            );
                            const originalEnd = new Date(draggingEvent.endDate);
                            const duration =
                              originalEnd.getTime() - originalStart.getTime();
                            const durationSlots = Math.ceil(
                              duration / (15 * 60 * 1000)
                            );
                            const heightPx = durationSlots * 16;
                            const eventColor =
                              draggingEvent.color ||
                              allCalendars.find(
                                (cal) => cal._id === draggingEvent.calendarId
                              )?.color ||
                              "#a8c7fa";

                            return (
                              <div
                                className="absolute left-0 right-0 px-0.5 py-0.5 text-xs font-medium select-none overflow-hidden border-2 border-dashed pointer-events-none"
                                style={{
                                  backgroundColor: `${eventColor}40`,
                                  borderColor: eventColor,
                                  height: `${heightPx}px`,
                                  borderRadius: "4px",
                                  top: 0,
                                  zIndex: 50,
                                }}
                              >
                                <div className="text-white truncate font-medium px-0.5">
                                  {draggingEvent.title || "No title"}
                                </div>
                              </div>
                            );
                          })()}
                        </>
                      )}

                    {eventsInSlot.length > 0 &&
                      eventsInSlot.map((event) => {
                        const eventStart = new Date(event.startDate);
                        const slotTime = new Date(currentDayDate);
                        slotTime.setHours(slot.hour, slot.minute, 0, 0);

                        const nextSlotTime = new Date(slotTime);
                        nextSlotTime.setMinutes(nextSlotTime.getMinutes() + 15);
                        const isFirstSlotForEvent =
                          eventStart >= slotTime && eventStart < nextSlotTime;

                        if (!isFirstSlotForEvent) return null;

                        return (
                          <EventCard
                            key={event._id}
                            event={event}
                            allCalendars={allCalendars}
                            columnInfo={eventColumns.get(event._id)}
                            resizingPreview={resizingPreview}
                            resizingStateRef={resizingStateRef}
                            draggingEvent={draggingEvent}
                            justResizedRef={justResizedRef}
                            lastEventClickRef={lastEventClickRef}
                            slotTime={slotTime}
                            userEvents={events}
                            onEventClick={(event, eventColor) => {
                              setSelectedEvent({
                                ...event,
                                color: eventColor,
                                calendarName: getCalendarName(
                                  allCalendars,
                                  event.calendarId
                                ),
                              });
                              setShowInfoModal(true);
                            }}
                            onResizeMouseDown={handleResizeMouseDown}
                            onDragStart={(event, offsetSlots) => {
                              setDraggingEvent(event);
                              setDragStartOffset(offsetSlots);
                            }}
                            onDragEnd={() => {
                              setDraggingEvent(null);
                              setDragOverSlot(null);
                              setDragStartOffset(null);
                            }}
                            baseDate={currentDayDate}
                          />
                        );
                      })}

                    {isFirst && contextTimeRange && (
                      <div className="absolute top-0.5 left-1 text-xs font-medium select-none text-white">
                        No title
                      </div>
                    )}

                    {isLast && contextTimeRange && (
                      <div className="absolute bottom-0.5 right-1 text-xs select-none text-white">
                        {contextTimeRange.start.toLocaleTimeString("default", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        -{" "}
                        {contextTimeRange.end.toLocaleTimeString("default", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <CreateEventModal
          selectedTimeRange={contextTimeRange}
          isOpen={showModal}
          onClose={() => {
            closeModal();
            setDragStart(null);
            setDragEnd(null);
            setEditingColor(user?.defaultCalendar?.color || "#a8c7fa");
          }}
          onSave={(eventData) => handleCreateEvent(eventData, contextTimeRange)}
          onColorChange={setEditingColor}
          onTimeRangeChange={(newTimeRange) => openModal(newTimeRange)}
        />
      )}
      {showTasksModal && selectedDay && (
        <TasksListModal
          tasks={getEventsForDay()}
          isOpen={showTasksModal}
          onClose={() => setShowTasksModal(false)}
        />
      )}
      {showInfoModal && selectedEvent && (
        <InfoEventModal
          event={selectedEvent}
          isOpen={showInfoModal}
          onClose={() => {
            setShowInfoModal(false);
            setSelectedEvent(null);
          }}
          onEdit={(event) => {
            navigate(EDIT_EVENT_ROUTE, { state: { event } });
          }}
          onDelete={async (event) => {
            await deleteEvent(event._id);
            setEvents((prevEvents) =>
              prevEvents.filter((e) => e._id !== event._id)
            );
          }}
          onLeave={async (event) => {
            await leaveEvent(event._id);
            setEvents((prevEvents) =>
              prevEvents.filter((e) => e._id !== event._id)
            );
          }}
          onAttendanceUpdate={(
            eventId,
            attendeeUserId,
            status,
            occurrenceDate
          ) => {
            setEvents((prevEvents) =>
              prevEvents.map((e) => {
                if (e._id !== eventId) return e;
                if (occurrenceDate) {
                  const eOcc = e.occurrenceDate
                    ? new Date(e.occurrenceDate).toISOString().split("T")[0]
                    : null;
                  const targetOcc = new Date(occurrenceDate)
                    .toISOString()
                    .split("T")[0];
                  if (eOcc !== targetOcc) return e;
                }
                return {
                  ...e,
                  users: e.users.map((u) =>
                    u._id === attendeeUserId ? { ...u, attend: status } : u
                  ),
                };
              })
            );
            setSelectedEvent((prev) => {
              if (!prev || prev._id !== eventId) return prev;
              return {
                ...prev,
                users: prev.users.map((u) =>
                  u._id === attendeeUserId ? { ...u, attend: status } : u
                ),
              };
            });
          }}
        />
      )}
    </div>
  );
}
