import CreateEventModal from "../../components/modals/CreateEventModal.jsx";
import TasksListModal from "../../components/modals/TasksListModal.jsx";
import InfoEventModal from "../../components/modals/InfoEventModal.jsx";
import { useState, useEffect, useRef, useCallback, useMemo, use } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Chevron from "../../assets/Icon/chevron.svg?react";
import { selectDate, resetToToday } from "../../store/features/calendarSlice";
import {
  fetchCalendars,
  fetchIntegratedCalendars,
  clearIntegratedCalendars,
} from "../../store/features/calendarsSlice";
import { getTasks } from "../../http/tasksApi";
import { addTask, setTasks } from "../../store/features/tasksSlice";
import { useNotification } from "../../contexts/NotificationContext";
import { useEventModal } from "../../contexts/EventModalContext";
import { useWebSocket } from "../../contexts/WebSocketContext";
import { isSuccessResponse } from "../../http";
import { EDIT_EVENT_ROUTE } from "../../utils/consts";
import {
  getEvents,
  createEvent,
  deleteEvent,
  updateEvent,
  getEventById,
  leaveEvent,
} from "../../http/eventApi.js";

export default function CalendarPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showNotification, showReminderNotification } = useNotification();
  const { subscribe, unsubscribe } = useWebSocket();
  const {
    showModal,
    selectedTimeRange: contextTimeRange,
    openModal,
    closeModal,
  } = useEventModal();
  const { selectedDate, currentDate } = useSelector((state) => state.calendar);
  const { myCalendars, otherCalendars, integratedCalendars } = useSelector(
    (state) => state.calendars
  );
  const tasks = useSelector((state) => state.tasks);
  const user = useSelector((state) => state.user);
  const googleSyncEnabled = useSelector(
    (state) => state.user.googleCalendarSync
  );
  const peopleEvents = useSelector((state) => state.peopleEvents?.events || []);

  const [currentWeek, setCurrentWeek] = useState([]);
  const [weekStartDate, setWeekStartDate] = useState(null);
  const prevWeekStartRef = useRef(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);
  const [editingColor, setEditingColor] = useState("#a8c7fa");
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [draggingEvent, setDraggingEvent] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const [dragStartOffset, setDragStartOffset] = useState(null);
  const [resizingPreview, setResizingPreview] = useState(null);
  const resizingStateRef = useRef(null);
  const justResizedRef = useRef(false);
  const lastEventClickRef = useRef({ id: null, timestamp: 0 });

  const [events, setEvents] = useState([]);
  const [integratedEvents, setIntegratedEvents] = useState([]);

  const SLOT_DURATION_MS = 15 * 60 * 1000;
  const SLOT_HEIGHT_PX = 16;

  const allCalendars = googleSyncEnabled
    ? [...myCalendars, ...otherCalendars, ...integratedCalendars]
    : [...myCalendars, ...otherCalendars];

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

  const fetchedEvents = useRef(false);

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
              getCalendarColor(fetchedEvent.calendarId) ||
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
                    fetchedEvent.updatedData?.calendarId ||
                      fetchedEvent.event?.calendarId ||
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

  useEffect(() => {
    async function LoadEvents() {
      try {
        if (
          currentWeek.length === 0 ||
          allCalendars.filter((c) => !c.source).length === 0 ||
          events.length > 0 ||
          (events.length == 0 && fetchedEvents.current)
        )
          return;
        fetchedEvents.current = true;
        const startDate = new Date(currentWeek[0].getTime() - 3600 * 1000);
        const endDate = new Date(currentWeek[6].getTime() + 3600 * 1000 * 24);
        const eventList = await getEvents(
          allCalendars
            .filter((cal) => cal.source === undefined && cal._id)
            .map((cal) => cal._id),
          startDate,
          endDate
        );
        setEvents(eventList);
      } catch (e) {}
    }
    LoadEvents();
  }, [allCalendars, currentWeek, events.length]);

  useEffect(() => {
    async function LoadIntegratedEvents() {
      if (!googleSyncEnabled) return;
      if (allCalendars.length === 0 || integratedEvents.length > 0) return;
      const startDate = new Date(currentWeek[0].getTime() - 3600 * 1000);
      const endDate = new Date(currentWeek[6].getTime() + 3600 * 1000 * 24);
      const eventList = await getEvents(
        integratedCalendars.map((cal) => cal._id),
        startDate,
        endDate,
        true
      );
      setIntegratedEvents(eventList);
    }
    LoadIntegratedEvents();
  }, [
    integratedCalendars,
    currentWeek,
    integratedEvents.length,
    googleSyncEnabled,
  ]);

  useEffect(() => {
    if (!googleSyncEnabled) {
      setIntegratedEvents([]);
    }
  }, [googleSyncEnabled]);

  useEffect(() => {
    async function fetchAllCalendars() {
      if (
        user?._id &&
        myCalendars.length === 0 &&
        otherCalendars.length === 0
      ) {
        await Promise.all([
          googleSyncEnabled
            ? dispatch(fetchIntegratedCalendars(user._id))
            : dispatch(clearIntegratedCalendars()),
          dispatch(fetchCalendars(user._id)),
        ]);
      }
    }
    fetchAllCalendars();
  }, [
    user,
    myCalendars.length,
    otherCalendars.length,
    googleSyncEnabled,
    dispatch,
  ]);

  useEffect(() => {
    const loadTasks = async () => {
      if (user?.defaultCalendar?._id) {
        try {
          const tasksResponse = await getTasks(user.defaultCalendar._id);
          if (isSuccessResponse(tasksResponse)) {
            const tasksData = tasksResponse.data;
            dispatch(setTasks(tasksData));
          }
        } catch (error) {
          console.error("Failed to load tasks:", error);
        }
      }
    };

    if (user?.defaultCalendar?._id) {
      loadTasks();
    }
  }, [user?.defaultCalendar?._id, dispatch]);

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

  useEffect(() => {
    const selectedDateObj = new Date(selectedDate);
    const startOfWeek = new Date(selectedDateObj);
    const dayOfWeek = selectedDateObj.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(selectedDateObj.getDate() - daysToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const week = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      week.push(day);
    }
    setCurrentWeek(week);
    setEvents([]);
    setIntegratedEvents([]);
    fetchedEvents.current = false;
    setWeekStartDate(startOfWeek.getTime());
  }, [selectedDate]);

  useEffect(() => {
    if (
      weekStartDate !== null &&
      prevWeekStartRef.current !== null &&
      weekStartDate !== prevWeekStartRef.current
    ) {
      if (!showModal) {
        setDragStart(null);
        setDragEnd(null);
      }
    }
    prevWeekStartRef.current = weekStartDate;
  }, [weekStartDate, showModal]);

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const period = hour < 12 ? "AM" : "PM";
        slots.push({
          hour,
          minute,
          time: `${displayHour}:${minute
            .toString()
            .padStart(2, "0")} ${period}`,
          key: `${hour}-${minute}`,
        });
      }
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  const timeToSlotIndex = (hour, minute) => {
    return timeSlots.findIndex(
      (slot) => slot.hour === hour && slot.minute === minute
    );
  };

  const dateToDayIndex = (date) => {
    return currentWeek.findIndex(
      (day) => day.toDateString() === new Date(date).toDateString()
    );
  };

  const handleTimeRangeChange = (newTimeRange) => {
    openModal(newTimeRange);

    const newDate = new Date(newTimeRange.start);
    const isDateInCurrentWeek = currentWeek.some(
      (day) => day.toDateString() === newDate.toDateString()
    );

    if (!isDateInCurrentWeek && currentWeek.length > 0) {
      dispatch(selectDate(newDate.toISOString().split("T")[0]));
    }
  };

  useEffect(() => {
    if (contextTimeRange && currentWeek.length > 0) {
      const startDayIndex = dateToDayIndex(contextTimeRange.start);
      const endDayIndex = dateToDayIndex(contextTimeRange.end);

      if (startDayIndex !== -1 && endDayIndex !== -1) {
        const startSlotIndex = timeToSlotIndex(
          contextTimeRange.start.getHours(),
          Math.floor(contextTimeRange.start.getMinutes() / 15) * 15
        );

        const endDate = new Date(contextTimeRange.end);
        endDate.setMinutes(endDate.getMinutes() - 1);
        const endSlotIndex = timeToSlotIndex(
          endDate.getHours(),
          Math.floor(endDate.getMinutes() / 15) * 15
        );

        if (startSlotIndex !== -1 && endSlotIndex !== -1) {
          setDragStart({
            dayIndex: startDayIndex,
            timeSlotIndex: startSlotIndex,
          });
          setDragEnd({ dayIndex: endDayIndex, timeSlotIndex: endSlotIndex });
        }
      }
    }
  }, [contextTimeRange, currentWeek]);

  const handleTimeSlotMouseDown = (dayIndex, timeSlotIndex) => {
    setIsDragging(true);
    setDragStart({ dayIndex, timeSlotIndex });
    setDragEnd({ dayIndex, timeSlotIndex });
  };

  const handleTimeSlotMouseEnter = (dayIndex, timeSlotIndex) => {
    if (isDragging && dragStart) {
      if (dayIndex === dragStart.dayIndex) {
        setDragEnd({ dayIndex, timeSlotIndex });
      }
    }
  };

  const handleTimeSlotMouseUp = () => {
    if (isDragging && dragStart && dragEnd) {
      const startDay = Math.min(dragStart.dayIndex, dragEnd.dayIndex);
      const endDay = Math.max(dragStart.dayIndex, dragEnd.dayIndex);
      const startTime = Math.min(
        dragStart.timeSlotIndex,
        dragEnd.timeSlotIndex
      );
      const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);

      const startDate = new Date(currentWeek[startDay]);
      const startSlot = timeSlots[startTime];
      startDate.setHours(startSlot.hour, startSlot.minute, 0, 0);

      const endDate = new Date(currentWeek[endDay]);
      const endSlot = timeSlots[endTime];
      endDate.setHours(endSlot.hour, endSlot.minute + 15, 0, 0);

      const timeRange = {
        start: startDate,
        end: endDate,
        dayIndex: startDay,
      };

      openModal(timeRange);
    }
    setIsDragging(false);
  };

  const handleResizeMouseDown = (e, event, edge) => {
    if (event.source || !event._id) return;

    e.preventDefault();
    e.stopPropagation();

    justResizedRef.current = true;

    const originalStart = new Date(event.startDate);
    const originalEnd = new Date(event.endDate);
    const initialY = e.clientY;

    resizingStateRef.current = {
      event,
      edge,
      initialY,
      originalStart,
      originalEnd,
      previewStart: originalStart,
      previewEnd: originalEnd,
      lastDeltaSlots: null,
    };

    const updatePreview = (deltaSlots) => {
      const state = resizingStateRef.current;
      if (!state) return;

      if (deltaSlots === state.lastDeltaSlots) return;

      let nextStart = state.originalStart;
      let nextEnd = state.originalEnd;

      if (state.edge === "top") {
        nextStart = new Date(
          state.originalStart.getTime() + deltaSlots * SLOT_DURATION_MS
        );
        if (nextStart >= state.originalEnd) {
          nextStart = new Date(state.originalEnd.getTime() - SLOT_DURATION_MS);
        }
      } else {
        nextEnd = new Date(
          state.originalEnd.getTime() + deltaSlots * SLOT_DURATION_MS
        );
        if (nextEnd <= state.originalStart) {
          nextEnd = new Date(state.originalStart.getTime() + SLOT_DURATION_MS);
        }
      }

      state.previewStart = nextStart;
      state.previewEnd = nextEnd;
      state.lastDeltaSlots = deltaSlots;

      setResizingPreview({
        _id: state.event._id,
        startDate: nextStart,
        endDate: nextEnd,
      });
    };

    const handleMouseMove = (moveEvent) => {
      const state = resizingStateRef.current;
      if (!state) return;
      const deltaY = moveEvent.clientY - state.initialY;
      const deltaSlots = Math.round(deltaY / SLOT_HEIGHT_PX);
      updatePreview(deltaSlots);
    };

    const handleMouseUp = async () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);

      const state = resizingStateRef.current;
      resizingStateRef.current = null;

      const finalStart = state?.previewStart;
      const finalEnd = state?.previewEnd;

      setResizingPreview(null);

      if (!state || !finalStart || !finalEnd) {
        setTimeout(() => {
          justResizedRef.current = false;
        }, 50);
        return;
      }

      if (
        finalStart.getTime() === state.originalStart.getTime() &&
        finalEnd.getTime() === state.originalEnd.getTime()
      ) {
        setTimeout(() => {
          justResizedRef.current = false;
        }, 50);
        return;
      }

      setEvents((prevEvents) =>
        prevEvents.map((e) =>
          e._id === state.event._id
            ? {
                ...e,
                startDate: finalStart,
                endDate: finalEnd,
              }
            : e
        )
      );

      justResizedRef.current = true;

      try {
        const response = await updateEvent(state.event._id, {
          startDate: finalStart.toISOString(),
          endDate: finalEnd.toISOString(),
        });

        if (isSuccessResponse(response)) {
          showNotification("Event updated successfully!");
        } else {
          throw new Error("Failed");
        }
      } catch (error) {
        console.error("Resize error:", error);
        showNotification("Failed to update event");
        setEvents((prevEvents) =>
          prevEvents.map((e) =>
            e._id === state.event._id
              ? {
                  ...e,
                  startDate: state.originalStart,
                  endDate: state.originalEnd,
                }
              : e
          )
        );
      } finally {
        setTimeout(() => {
          justResizedRef.current = false;
        }, 50);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const handleEventDrop = async () => {
    if (!draggingEvent || !dragOverSlot || dragStartOffset === null) return;

    if (!draggingEvent._id) {
      console.error("Event has no ID:", draggingEvent);
      showNotification("Cannot move this event");
      setDraggingEvent(null);
      setDragOverSlot(null);
      setDragStartOffset(null);
      return;
    }

    if (draggingEvent.source) {
      showNotification("Cannot move integrated events");
      setDraggingEvent(null);
      setDragOverSlot(null);
      setDragStartOffset(null);
      return;
    }

    const { dayIndex, timeSlotIndex } = dragOverSlot;

    const targetSlotIndex = timeSlotIndex - dragStartOffset;
    const slot = timeSlots[Math.max(0, targetSlotIndex)];

    const newStartDate = new Date(currentWeek[dayIndex]);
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
              ? {
                  ...e,
                  startDate: newStartDate,
                  endDate: newEndDate,
                }
              : e
          )
        );
        showNotification("Event updated successfully!");
      } else {
        showNotification("Failed to update event");
      }
    } catch (error) {
      console.error("Error updating event:", error);
      console.log("Error response:", error.response);
      if (
        error.response &&
        error.response.data &&
        (error.response.data.message || error.response.data.error)
      ) {
        showNotification(
          error.response.data.message || error.response.data.error
        );
      } else {
        showNotification("Failed to update event");
      }
    } finally {
      setDraggingEvent(null);
      setDragOverSlot(null);
      setDragStartOffset(null);
    }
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
      console.log(eventData);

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
            ? "Task created successfully!"
            : "Event created successfully!"
        );
        closeModal();
      } else {
        showNotification(
          "Failed to create " + (eventData.type === "Task" ? "task" : "event")
        );
      }
    } catch (error) {
      console.error("Create error:", error);
      showNotification(
        "Failed to create " + (eventData.type === "Task" ? "task" : "event")
      );
    }
  };

  const getCalendarColor = (calendarId) => {
    const calendar = allCalendars.find((cal) => cal._id === calendarId);
    return calendar?.color || "#a8c7fa";
  };

  const getCalendarName = (calendarId) => {
    const calendar = allCalendars.find((cal) => cal._id === calendarId);
    return calendar?.title || "My Calendar";
  };

  const getEventsForDayAndTime = (day, hour, minute) => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (event.fullDay) return false;
        if (event.type === "task") return false;

        if (!event.isPeopleEvent) {
          const calendar = allCalendars.find(
            (cal) => cal._id === event.calendarId
          );
          if (calendar && calendar.enabled === false) return false;
        }

        const eventStart = new Date(event.startDate);
        const eventEnd = new Date(event.endDate);
        const slotTime = new Date(day);
        slotTime.setHours(hour, minute, 0, 0);
        const nextSlotTime = new Date(slotTime);
        nextSlotTime.setMinutes(nextSlotTime.getMinutes() + 15);

        return (
          (slotTime >= eventStart && slotTime < eventEnd) ||
          (eventStart >= slotTime && eventStart < nextSlotTime)
        );
      });
  };

  const getEventsForDay = (day) => {
    return tasks.filter((task) => {
      if (!task.startDate) return false;
      const taskDate = new Date(task.startDate);
      return taskDate.toDateString() === day.toDateString();
    });
  };

  const getUncompletedTasksForDay = (day) => {
    return tasks.filter((task) => {
      if (!task.startDate || task.type != "task") return false;
      const taskDate = new Date(task.startDate);
      return taskDate.toDateString() === day.toDateString() && !task.completed;
    });
  };

  const getAllDayEventsForDay = (day) => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (!event.fullDay) return false;
        if (event.type === "task") return false;

        if (!event.isPeopleEvent) {
          const calendar = allCalendars.find(
            (cal) => cal._id === event.calendarId
          );
          if (calendar && calendar.enabled === false) return false;
        }

        const eventDate = new Date(event.startDate);
        return eventDate.toDateString() === day.toDateString();
      });
  };

  const getEventsForSpecificDay = (day) => {
    return visibleEvents
      .concat(integratedEvents)
      .concat(peopleEvents)
      .filter((event) => {
        if (event.fullDay) return false;
        if (event.type === "task") return false;

        if (!event.isPeopleEvent) {
          const calendar = allCalendars.find(
            (cal) => cal._id === event.calendarId
          );
          if (calendar && calendar.enabled === false) return false;
        }

        const eventDate = new Date(event.startDate);
        return eventDate.toDateString() === day.toDateString();
      });
  };

  const eventsOverlap = (event1, event2) => {
    const start1 = new Date(event1.startDate);
    const end1 = new Date(event1.endDate);
    const start2 = new Date(event2.startDate);
    const end2 = new Date(event2.endDate);

    return start1 < end2 && start2 < end1;
  };

  const assignEventColumns = (dayEvents) => {
    const eventColumns = new Map();
    const sortedEvents = [...dayEvents].sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    );

    sortedEvents.forEach((event) => {
      const overlapping = sortedEvents.filter(
        (e) => e._id !== event._id && eventsOverlap(event, e)
      );

      const usedColumns = new Set(
        overlapping
          .map((e) => eventColumns.get(e._id)?.column)
          .filter((c) => c !== undefined)
      );

      let column = 0;
      while (usedColumns.has(column) && column < 4) {
        column++;
      }

      const maxColumn = Math.max(column, ...Array.from(usedColumns), 0);

      eventColumns.set(event._id, {
        column: Math.min(column, 3),
        totalColumns: Math.min(maxColumn + 1, 4),
      });
    });

    sortedEvents.forEach((event) => {
      const overlapping = sortedEvents.filter(
        (e) => eventsOverlap(event, e) || e._id === event._id
      );
      const maxColumns = Math.max(
        ...overlapping.map((e) => eventColumns.get(e._id)?.totalColumns || 1)
      );
      const current = eventColumns.get(event._id);
      if (current) {
        eventColumns.set(event._id, {
          ...current,
          totalColumns: maxColumns,
        });
      }
    });

    return eventColumns;
  };

  const isTimeSlotSelected = (dayIndex, timeSlotIndex) => {
    if (showModal && contextTimeRange && dragStart && dragEnd) {
      const startDay = Math.min(dragStart.dayIndex, dragEnd.dayIndex);
      const endDay = Math.max(dragStart.dayIndex, dragEnd.dayIndex);
      const startTime = Math.min(
        dragStart.timeSlotIndex,
        dragEnd.timeSlotIndex
      );
      const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);

      return (
        dayIndex >= startDay &&
        dayIndex <= endDay &&
        timeSlotIndex >= startTime &&
        timeSlotIndex <= endTime
      );
    }

    if (!isDragging || !dragStart || !dragEnd) return false;

    const startDay = Math.min(dragStart.dayIndex, dragEnd.dayIndex);
    const endDay = Math.max(dragStart.dayIndex, dragEnd.dayIndex);
    const startTime = Math.min(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);

    return (
      dayIndex >= startDay &&
      dayIndex <= endDay &&
      timeSlotIndex >= startTime &&
      timeSlotIndex <= endTime
    );
  };

  const isFirstSelectedSlot = (dayIndex, timeSlotIndex) => {
    if ((!isDragging && !showModal) || !dragStart || !dragEnd) return false;
    const startDay = Math.min(dragStart.dayIndex, dragEnd.dayIndex);
    const startTime = Math.min(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    return dayIndex === startDay && timeSlotIndex === startTime;
  };

  const isLastSelectedSlot = (dayIndex, timeSlotIndex) => {
    if ((!isDragging && !showModal) || !dragStart || !dragEnd) return false;
    const endDay = Math.max(dragStart.dayIndex, dragEnd.dayIndex);
    const endTime = Math.max(dragStart.timeSlotIndex, dragEnd.timeSlotIndex);
    return dayIndex === endDay && timeSlotIndex === endTime;
  };

  const getCurrentTimePosition = () => {
    const now = currentTime;
    const hours = now.getHours();
    const minutes = now.getMinutes();

    const totalMinutesFromMidnight = hours * 60 + minutes;
    const pixelsFromTop = (totalMinutesFromMidnight / 15) * 16;

    return pixelsFromTop;
  };

  const getTodayColumnIndex = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return currentWeek.findIndex((day) => {
      const dayDate = new Date(day);
      dayDate.setHours(0, 0, 0, 0);
      return dayDate.getTime() === today.getTime();
    });
  };

  return (
    <>
      <div className="w-full h-full bg-[#131314] rounded-3xl p-6 flex flex-col">
        <div className="flex items-center justify-between mb-6"></div>
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-[64px_repeat(7,1fr)]">
              <div
                className="sticky top-0 z-20 bg-[#131314] border-b border-[#2a2a2a]"
                style={{ minHeight: "80px", height: "auto" }}
              ></div>

              {currentWeek.map((day, dayIndex) => {
                const dayTasks = getUncompletedTasksForDay(day);
                const allDayEvents = getAllDayEventsForDay(day);
                const taskCount = dayTasks.length;

                return (
                  <div
                    key={`header-${dayIndex}`}
                    className="border-b border-l border-[#2a2a2a] sticky top-0 z-20 bg-[#131314] flex flex-col items-center justify-start py-1"
                    style={{
                      minHeight: "80px",
                      height: "auto",
                      maxHeight: "200px",
                      overflow: "hidden",
                    }}
                  >
                    <div className="text-xs text-gray-400">
                      {day.toLocaleDateString("en-US", { weekday: "short" })}
                    </div>
                    <div
                      className={`text-lg font-medium ${
                        day.toDateString() ===
                        new Date(currentDate).toDateString()
                          ? "text-[#a8c7fa] bg-[#a8c7fa]/20 rounded-full w-7 h-7 flex items-center justify-center"
                          : "text-white"
                      }`}
                    >
                      {day.getDate()}
                    </div>

                    {/* All-day події */}
                    <div className="w-full px-1 flex flex-col gap-1 mt-1">
                      {allDayEvents.map((event) => {
                        const eventColor =
                          event.color ||
                          getCalendarColor(event.calendarId) ||
                          "#a8c7fa";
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
                                calendarName: getCalendarName(event.calendarId),
                              });
                              setShowInfoModal(true);
                            }}
                          >
                            {event.title || "No title"}
                          </button>
                        );
                      })}
                    </div>

                    {/* Задачі */}
                    {taskCount > 0 && (
                      <div className="w-full px-1 flex flex-col gap-1 mt-1">
                        <button
                          className="w-full px-2 py-0.5 bg-[#a8c7fa]/20 hover:bg-[#a8c7fa]/30 text-[#a8c7fa] text-xs rounded transition-colors truncate"
                          onClick={() => {
                            setSelectedDay(day);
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
                );
              })}

              {/* Колонка з часом */}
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

              {/* Дні тижня - часові слоти */}
              {currentWeek.map((day, dayIndex) => {
                const dayEvents = getEventsForSpecificDay(day);
                const eventColumns = assignEventColumns(dayEvents);
                return (
                  <div
                    key={dayIndex}
                    className="border-l border-[#2a2a2a] relative"
                  >
                    {dayIndex === getTodayColumnIndex() && (
                      <div
                        className="absolute left-0 right-0 z-10 pointer-events-none"
                        style={{
                          top: `${getCurrentTimePosition()}px`,
                        }}
                      >
                        <div className="absolute -left-1.5 -top-[5px] w-3 h-3 bg-red-500 rounded-full" />
                        <div className="w-full h-0.5 bg-red-500" />
                      </div>
                    )}

                    {timeSlots.map((slot, timeSlotIndex) => {
                      const events = getEventsForDayAndTime(
                        currentWeek[dayIndex],
                        slot.hour,
                        slot.minute
                      );
                      const isSelected = isTimeSlotSelected(
                        dayIndex,
                        timeSlotIndex
                      );
                      const isFirst = isFirstSelectedSlot(
                        dayIndex,
                        timeSlotIndex
                      );
                      const isLast = isLastSelectedSlot(
                        dayIndex,
                        timeSlotIndex
                      );

                      return (
                        <div
                          key={`${dayIndex}-${slot.key}`}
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
                              : dragOverSlot?.dayIndex === dayIndex &&
                                dragOverSlot?.timeSlotIndex === timeSlotIndex &&
                                draggingEvent
                              ? "#a8c7fa20"
                              : undefined,
                            borderBottom:
                              isSelected && !isLast
                                ? "none"
                                : slot.minute === 45 && !isSelected
                                ? undefined
                                : "none",
                          }}
                          onMouseDown={() =>
                            handleTimeSlotMouseDown(dayIndex, timeSlotIndex)
                          }
                          onMouseEnter={() =>
                            handleTimeSlotMouseEnter(dayIndex, timeSlotIndex)
                          }
                          onMouseUp={handleTimeSlotMouseUp}
                          onDragOver={(e) => {
                            if (draggingEvent) {
                              e.preventDefault();
                              setDragOverSlot({ dayIndex, timeSlotIndex });
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleEventDrop();
                          }}
                        >
                          {/* Preview події при перетягуванні - показуємо на слоті де буде початок події */}
                          {draggingEvent &&
                            dragOverSlot?.dayIndex === dayIndex &&
                            dragStartOffset !== null &&
                            timeSlotIndex ===
                              dragOverSlot?.timeSlotIndex - dragStartOffset && (
                              <>
                                {(() => {
                                  const originalStart = new Date(
                                    draggingEvent.startDate
                                  );
                                  const originalEnd = new Date(
                                    draggingEvent.endDate
                                  );
                                  const duration =
                                    originalEnd.getTime() -
                                    originalStart.getTime();
                                  const durationSlots = Math.ceil(
                                    duration / (15 * 60 * 1000)
                                  );
                                  const heightPx = durationSlots * 16;
                                  const eventColor = getCalendarColor(
                                    draggingEvent.calendarId
                                  );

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

                          {/* Відображення подій */}
                          {(() => {
                            const eventsInSlot = getEventsForDayAndTime(
                              day,
                              slot.hour,
                              slot.minute
                            );

                            if (eventsInSlot.length > 0) {
                              return eventsInSlot.map((event) => {
                                const eventStart = new Date(event.startDate);
                                const eventEnd = new Date(event.endDate);
                                const slotTime = new Date(day);
                                slotTime.setHours(slot.hour, slot.minute, 0, 0);

                                const nextSlotTime = new Date(slotTime);
                                nextSlotTime.setMinutes(
                                  nextSlotTime.getMinutes() + 15
                                );
                                const isFirstSlotForEvent =
                                  eventStart >= slotTime &&
                                  eventStart < nextSlotTime;

                                if (!isFirstSlotForEvent) return null;

                                const isResizingCurrent =
                                  resizingPreview?._id === event._id;
                                const displayStart = isResizingCurrent
                                  ? new Date(resizingPreview.startDate)
                                  : eventStart;
                                const displayEnd = isResizingCurrent
                                  ? new Date(resizingPreview.endDate)
                                  : eventEnd;

                                const minutesFromSlotStart =
                                  (displayStart.getTime() -
                                    slotTime.getTime()) /
                                  (60 * 1000);
                                const topOffsetFromStart =
                                  (minutesFromSlotStart / 15) * SLOT_HEIGHT_PX;

                                const durationMs =
                                  displayEnd.getTime() - displayStart.getTime();
                                const durationMinutes =
                                  durationMs / (60 * 1000);
                                const heightPx =
                                  (durationMinutes / 15) * SLOT_HEIGHT_PX;

                                const topOffset = topOffsetFromStart;

                                const isDuplicatePeopleEvent =
                                  event.isPeopleEvent &&
                                  visibleEvents.some(
                                    (e) => e._id === event._id
                                  );

                                const eventColor =
                                  event.color ||
                                  getCalendarColor(event.calendarId) ||
                                  "#a8c7fa";

                                const columnInfo = eventColumns.get(
                                  event._id
                                ) || {
                                  column: 0,
                                  totalColumns: 1,
                                };

                                const widthPercent =
                                  100 / columnInfo.totalColumns;
                                const leftPercent =
                                  columnInfo.column * widthPercent;

                                return (
                                  <div
                                    key={`${event._id}-${
                                      event.occurrenceDate || event.startDate
                                    }`}
                                    draggable={
                                      !event.source &&
                                      !!event._id &&
                                      !event.isPeopleEvent
                                    }
                                    className="group absolute px-0.5 py-0.5 cursor-pointer text-xs font-medium select-none overflow-hidden"
                                    style={{
                                      backgroundColor: isResizingCurrent
                                        ? `${eventColor}90`
                                        : event.isPeopleEvent
                                        ? "transparent"
                                        : eventColor,
                                      zIndex: 5 + columnInfo.column,
                                      height: `${heightPx}px`,
                                      borderRadius: "4px",
                                      left: `${leftPercent}%`,
                                      width: `${widthPercent}%`,
                                      top: `${topOffset}px`,
                                      opacity:
                                        draggingEvent?._id === event._id
                                          ? 0.5
                                          : isDuplicatePeopleEvent
                                          ? 0.7
                                          : 1,
                                      cursor:
                                        event.source ||
                                        !event._id ||
                                        event.isPeopleEvent
                                          ? "pointer"
                                          : "move",
                                      border: isResizingCurrent
                                        ? `2px dashed ${eventColor}`
                                        : event.isPeopleEvent
                                        ? `2px dashed ${eventColor}`
                                        : "none",
                                      color: event.isPeopleEvent
                                        ? eventColor
                                        : "#1e1f20",
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (justResizedRef.current) {
                                        justResizedRef.current = false;
                                        return;
                                      }
                                      if (
                                        resizingStateRef.current ||
                                        resizingPreview?._id === event._id
                                      ) {
                                        return;
                                      }
                                      const now = Date.now();
                                      if (
                                        lastEventClickRef.current.id ===
                                          event._id &&
                                        now -
                                          lastEventClickRef.current.timestamp <
                                          600
                                      ) {
                                        return;
                                      }
                                      lastEventClickRef.current = {
                                        id: event._id,
                                        timestamp: now,
                                      };
                                      setSelectedEvent({
                                        ...event,
                                        color: eventColor,
                                        calendarName: getCalendarName(
                                          event.calendarId
                                        ),
                                      });
                                      setShowInfoModal(true);
                                    }}
                                    onDragStart={(e) => {
                                      if (!event.source && event._id) {
                                        setDraggingEvent(event);

                                        const rect =
                                          e.currentTarget.getBoundingClientRect();
                                        const clickY = e.clientY - rect.top;

                                        const clickOffsetSlots = Math.floor(
                                          clickY / 16
                                        );
                                        setDragStartOffset(clickOffsetSlots);

                                        e.dataTransfer.effectAllowed = "move";
                                      } else {
                                        e.preventDefault();
                                      }
                                    }}
                                    onDragEnd={() => {
                                      setDraggingEvent(null);
                                      setDragOverSlot(null);
                                      setDragStartOffset(null);
                                    }}
                                    onMouseDown={(e) => {
                                      if (!event.source) {
                                        e.stopPropagation();
                                      }
                                    }}
                                    onMouseEnter={(e) => e.stopPropagation()}
                                    onMouseUp={(e) => {
                                      if (!resizingStateRef.current) {
                                        e.stopPropagation();
                                      }
                                    }}
                                  >
                                    {!event.source &&
                                      event._id &&
                                      !event.isPeopleEvent && (
                                        <div
                                          className="absolute -top-1 left-0 right-0 h-2 cursor-n-resize opacity-0 group-hover:opacity-100"
                                          onMouseDown={(resizeEvent) =>
                                            handleResizeMouseDown(
                                              resizeEvent,
                                              event,
                                              "top"
                                            )
                                          }
                                        />
                                      )}
                                    <div
                                      className="truncate font-medium px-0.5"
                                      style={{
                                        fontSize:
                                          columnInfo.totalColumns > 2
                                            ? "10px"
                                            : "12px",
                                        color: event.isPeopleEvent
                                          ? eventColor
                                          : "#1e1f20",
                                      }}
                                    >
                                      {event.title || "No title"}
                                    </div>
                                    {heightPx > 24 && (
                                      <div
                                        className="opacity-90 px-0.5 absolute bottom-1 right-1"
                                        style={{
                                          fontSize: "10px",
                                          color: event.isPeopleEvent
                                            ? eventColor
                                            : "#1e1f20",
                                        }}
                                      >
                                        {displayStart.toLocaleTimeString(
                                          "en-US",
                                          {
                                            hour: "numeric",
                                            minute: "2-digit",
                                            hour12: true,
                                          }
                                        )}
                                        {" - "}
                                        {displayEnd.toLocaleTimeString(
                                          "en-US",
                                          {
                                            hour: "numeric",
                                            minute: "2-digit",
                                            hour12: true,
                                          }
                                        )}
                                      </div>
                                    )}

                                    {!event.source &&
                                      event._id &&
                                      !event.isPeopleEvent && (
                                        <div
                                          className="absolute -bottom-1 left-0 right-0 h-2 cursor-s-resize opacity-0 group-hover:opacity-100"
                                          onMouseDown={(resizeEvent) =>
                                            handleResizeMouseDown(
                                              resizeEvent,
                                              event,
                                              "bottom"
                                            )
                                          }
                                        />
                                      )}
                                  </div>
                                );
                              });
                            }

                            return (
                              isFirst && (
                                <div className="absolute top-0.5 left-1 text-xs font-medium select-none text-white">
                                  No title
                                </div>
                              )
                            );
                          })()}

                          {isLast && contextTimeRange && (
                            <div className="absolute bottom-0.5 right-1 text-xs select-none text-white">
                              {contextTimeRange.start.toLocaleTimeString(
                                "default",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}{" "}
                              -{" "}
                              {contextTimeRange.end.toLocaleTimeString(
                                "default",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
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
            onSave={handleCreateEvent}
            onColorChange={setEditingColor}
            onTimeRangeChange={handleTimeRangeChange}
          />
        )}
        {showTasksModal && selectedDay && (
          <TasksListModal
            tasks={getEventsForDay(selectedDay)}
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
    </>
  );
}
