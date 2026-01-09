import { useState, useEffect, useMemo, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectDate, setVisibleSpan } from "../../store/features/calendarSlice";
import { useNotification } from "../../contexts/NotificationContext";
import { useEventModal } from "../../contexts/EventModalContext";
import { useWebSocket } from "../../contexts/WebSocketContext";
import { EDIT_EVENT_ROUTE } from "../../utils/consts";
import {
  deleteEvent,
  leaveEvent,
  getEventById,
  createEvent,
} from "../../http/eventApi";
import { isSuccessResponse } from "../../http";
import { addTask } from "../../store/features/tasksSlice";
import { useCalendarEvents } from "./hooks/useCalendarEvents";
import { getCalendarColor, getCalendarName } from "./utils/eventUtils";
import CreateEventModal from "../../components/modals/CreateEventModal.jsx";
import InfoEventModal from "../../components/modals/InfoEventModal.jsx";
import TasksListModal from "../../components/modals/TasksListModal.jsx";

export default function MonthView() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showNotification, showReminderNotification } = useNotification();
  const {
    showModal,
    selectedTimeRange: contextTimeRange,
    openModal,
    closeModal,
  } = useEventModal();
  const { selectedDate, currentDate, visibleMonth } = useSelector(
    (state) => state.calendar
  );
  const tasks = useSelector((state) => state.tasks);
  const user = useSelector((state) => state.user);

  const [year, month] = visibleMonth.split("-").map(Number);

  const startDate = useMemo(() => {
    const d = new Date(year, month - 1, 1);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [year, month]);

  const endDate = useMemo(() => {
    const d = new Date(year, month, 0);
    d.setHours(23, 59, 59, 999);
    return d;
  }, [year, month]);

  const {
    events,
    setEvents,
    integratedEvents,
    setIntegratedEvents,
    peopleEvents,
    allCalendars,
  } = useCalendarEvents(startDate, endDate);

  const { myCalendars } = useSelector((state) => state.calendars);
  const { subscribe, unsubscribe } = useWebSocket();
  const fetchedEvents = useRef(false);

  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [editingColor, setEditingColor] = useState("#a8c7fa");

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
    subscribe("calendar-month-page", handleNotification);
    return () => unsubscribe("calendar-month-page");
  }, [subscribe, unsubscribe, showNotification, allCalendars]);

  const allEvents = useMemo(
    () => [...events, ...integratedEvents, ...peopleEvents],
    [events, integratedEvents, peopleEvents]
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const totalDays = lastDay.getDate();

    const firstDayIndex = (firstDay.getDay() + 6) % 7;
    const prevMonthLastDay = new Date(year, month - 1, 0).getDate();

    const days = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;
      const date = new Date(year, month - 2, day);
      days.push({ date, isCurrentMonth: false, day });
    }

    for (let i = 1; i <= totalDays; i++) {
      const date = new Date(year, month - 1, i);
      days.push({ date, isCurrentMonth: true, day: i });
    }

    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      const date = new Date(year, month, i);
      days.push({ date, isCurrentMonth: false, day: i });
    }

    return days;
  }, [year, month]);

  const getEventsForDay = (date) => {
    return allEvents.filter((event) => {
      if (event.type === "task") return false;
      const calendar = allCalendars.find((cal) => cal._id === event.calendarId);
      if (calendar && calendar.enabled === false && !event.isPeopleEvent)
        return false;

      const eventDate = new Date(event.startDate);
      const dateStr = date.toDateString();

      if (event.fullDay) {
        return eventDate.toDateString() === dateStr;
      }

      const eventEndDate = new Date(event.endDate);
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      return eventDate <= dayEnd && eventEndDate >= dayStart;
    });
  };

  const getTasksForDay = (date) => {
    return tasks.filter((task) => {
      if (!task.startDate || task.completed) return false;
      const taskDate = new Date(task.startDate);
      return taskDate.toDateString() === date.toDateString();
    });
  };

  const handleDayClick = (date, isCurrentMonth) => {
    if (!isCurrentMonth) return;

    const dateStr = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    dispatch(selectDate(dateStr));
    dispatch(setVisibleSpan("day"));
  };

  const handleEventClick = (e, event) => {
    e.stopPropagation();
    const eventColor =
      event.color || getCalendarColor(allCalendars, event.calendarId);
    setSelectedEvent({
      ...event,
      color: eventColor,
      calendarName: getCalendarName(allCalendars, event.calendarId),
    });
    setShowInfoModal(true);
  };

  const isToday = (date) => {
    const today = new Date(currentDate);
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date) => {
    if (!selectedDate) return false;
    const selected = new Date(selectedDate);
    return date.toDateString() === selected.toDateString();
  };

  const handleCreateEvent = async (eventData) => {
    try {
      const newEvent = {
        title:
          eventData.title ||
          (eventData.type === "Task" ? "New Task" : "New Event"),
        description: eventData.description || "",
        startDate: eventData.startDate,
        endDate: eventData.endDate,
        calendarId: eventData.calendarId || user?.defaultCalendar?._id,
        completed: false,
        fullDay: eventData.fullDay,
        type: eventData.type.toLowerCase(),
        color: eventData.color,
        recurring: eventData.recurring,
        participants: eventData.participants,
      };

      const response = await createEvent(newEvent);
      newEvent._id = response.data._id;
      eventData._id = response.data._id;
      if (isSuccessResponse(response)) {
        if (eventData.type === "task") {
          dispatch(
            addTask({
              _id: response.data._id,
              ...newEvent,
              date: newEvent.startDate.toISOString(),
            })
          );
        } else {
          setEvents((e) => [...e, response.data]);
        }
        showNotification(
          eventData.type === "task"
            ? "Task created successfully"
            : "Event created successfully"
        );
      }
    } catch (error) {
      console.error("Error creating event:", error);
      showNotification("Failed to create event");
    }
  };

  const handleTimeRangeChange = (newTimeRange) => {
    // This can be used if needed for month view
  };

  return (
    <div className="w-full h-full bg-[#131314] rounded-3xl p-6 flex flex-col">
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-2 mb-2 pb-2">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div
              key={day}
              className="text-center text-xs font-medium text-gray-400"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="flex-1 min-h-0">
          <div className="h-full grid grid-cols-7 grid-rows-6 border border-[#2a2a2a] rounded-lg overflow-hidden">
            {calendarDays.map((dayInfo, index) => {
              const { date, isCurrentMonth, day } = dayInfo;
              const dayEvents = getEventsForDay(date);
              const dayTasks = getTasksForDay(date);
              const totalItems = dayEvents.length + dayTasks.length;
              const displayEvents = dayEvents.slice(0, 3);
              const hasMore = totalItems > 3;

              return (
                <div
                  key={index}
                  className={`p-2 cursor-pointer transition-colors overflow-y-auto ${
                    index % 7 !== 6 ? "border-r border-[#2a2a2a]" : ""
                  } ${index < 35 ? "border-b border-[#2a2a2a]" : ""} ${
                    isCurrentMonth
                      ? "hover:bg-[#1a1a1a]"
                      : "opacity-40 hover:opacity-60"
                  } `}
                  onClick={() => handleDayClick(date, isCurrentMonth)}
                >
                  {/* Day number */}
                  <div className="flex justify-between items-start mb-1">
                    <span
                      className={`text-sm font-medium ${
                        isToday(date)
                          ? "bg-[#a8c7fa] text-[#1e1f20] rounded-full w-6 h-6 flex items-center justify-center"
                          : isCurrentMonth
                          ? "text-white"
                          : "text-gray-500"
                      }`}
                    >
                      {day}
                    </span>
                  </div>

                  {/* Events */}
                  <div className="flex flex-col gap-1">
                    {displayEvents.map((event) => {
                      const eventColor =
                        event.color ||
                        getCalendarColor(allCalendars, event.calendarId) ||
                        "#a8c7fa";

                      const isDuplicatePeopleEvent =
                        event.isPeopleEvent &&
                        events.some((e) => e._id === event._id);

                      return (
                        <button
                          key={`${event._id}-${
                            event.occurrenceDate || event.startDate
                          }`}
                          className="w-full px-1.5 py-0.5 text-xs rounded transition-colors truncate text-left hover:opacity-80"
                          style={{
                            backgroundColor: event.isPeopleEvent
                              ? "transparent"
                              : event.fullDay
                              ? eventColor
                              : `${eventColor}80`,
                            color: event.isPeopleEvent
                              ? eventColor
                              : event.fullDay
                              ? "#1e1f20"
                              : "#fff",
                            border: event.isPeopleEvent
                              ? `1px dashed ${eventColor}`
                              : "none",
                            opacity: isDuplicatePeopleEvent ? 0.7 : 1,
                          }}
                          onClick={(e) => handleEventClick(e, event)}
                        >
                          {event.title || "No title"}
                          {!event.fullDay && (
                            <span className="text-[10px] flex justify-end">
                              {new Date(event.startDate).toLocaleTimeString(
                                "en-US",
                                {
                                  hour: "numeric",
                                  minute: "2-digit",
                                  hour12: true,
                                }
                              )}
                              {" - "}
                              {new Date(event.endDate).toLocaleTimeString(
                                "en-US",
                                {
                                  hour: "numeric",
                                  minute: "2-digit",
                                  hour12: true,
                                }
                              )}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Tasks indicator */}
                    {dayTasks.length > 0 && displayEvents.length < 3 && (
                      <button
                        className="w-full px-1.5 py-0.5 bg-[#a8c7fa]/20 hover:bg-[#a8c7fa]/30 text-[#a8c7fa] text-xs rounded transition-colors truncate text-left"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDay(date);
                          setShowTasksModal(true);
                        }}
                      >
                        {dayTasks.length === 1
                          ? dayTasks[0].title || "No title"
                          : `${dayTasks.length} tasks`}
                      </button>
                    )}

                    {/* More indicator */}
                    {hasMore && (
                      <button
                        className="w-full px-1.5 py-0.5 text-xs text-gray-400 hover:text-white transition-colors text-left"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDayClick(date, isCurrentMonth);
                        }}
                      >
                        +{totalItems - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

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

      {showTasksModal && selectedDay && (
        <TasksListModal
          tasks={getTasksForDay(selectedDay)}
          isOpen={showTasksModal}
          onClose={() => setShowTasksModal(false)}
        />
      )}

      {showModal && (
        <CreateEventModal
          selectedTimeRange={contextTimeRange}
          isOpen={showModal}
          onClose={() => {
            closeModal();
            setEditingColor(user?.defaultCalendar?.color || "#a8c7fa");
          }}
          onSave={handleCreateEvent}
          onColorChange={setEditingColor}
          onTimeRangeChange={handleTimeRangeChange}
        />
      )}
    </div>
  );
}
