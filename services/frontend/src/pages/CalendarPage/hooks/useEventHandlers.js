import { useState, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useNotification } from "../../../contexts/NotificationContext";
import { createEvent, updateEvent, deleteEvent } from "../../../http/eventApi";
import { addTask } from "../../../store/features/tasksSlice";
import { isSuccessResponse } from "../../../http";
import { SLOT_DURATION_MS, SLOT_HEIGHT_PX } from "../utils/timeSlots";

export const useEventHandlers = (
  events,
  setEvents,
  allCalendars,
  closeModal
) => {
  const { showNotification } = useNotification();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);

  const [draggingEvent, setDraggingEvent] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const [dragStartOffset, setDragStartOffset] = useState(null);
  const [resizingPreview, setResizingPreview] = useState(null);
  const resizingStateRef = useRef(null);
  const justResizedRef = useRef(false);
  const lastEventClickRef = useRef({ id: null, timestamp: 0 });

  const handleCreateEvent = async (eventData, contextTimeRange) => {
    if (!contextTimeRange) return;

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

  return {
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
  };
};
