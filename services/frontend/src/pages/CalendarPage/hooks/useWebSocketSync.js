import { useEffect } from "react";
import { useWebSocket } from "../../../contexts/WebSocketContext";
import { useNotification } from "../../../contexts/NotificationContext";

export const useWebSocketSync = (
  componentId,
  setEvents,
  setIntegratedEvents,
  allCalendars
) => {
  const { subscribe, unsubscribe } = useWebSocket();
  const { showNotification, showReminderNotification } = useNotification();

  useEffect(() => {
    const handleNotification = async (data) => {
      if (data.type === "reminder") {
        showReminderNotification(data.event, data.reminder);
        return;
      }
      if (data.type === "event_deleted" && data.eventId) {
        setEvents((prevEvents) =>
          prevEvents.filter((e) => e._id !== data.eventId)
        );
        setIntegratedEvents((prevEvents) =>
          prevEvents.filter((e) => e._id !== data.eventId)
        );
      } else if (data.type === "event_updated" && data.event) {
        const eventCalendar = allCalendars.find(
          (cal) => cal._id === data.event.calendarId
        );
        if (eventCalendar?.source) {
          setIntegratedEvents((prevEvents) =>
            prevEvents.map((e) =>
              e._id === data.event._id ? { ...e, ...data.event } : e
            )
          );
        } else {
          setEvents((prevEvents) =>
            prevEvents.map((e) =>
              e._id === data.event._id ? { ...e, ...data.event } : e
            )
          );
        }
      } else if (data.type === "event_created" && data.event) {
        const eventCalendar = allCalendars.find(
          (cal) => cal._id === data.event.calendarId
        );
        if (eventCalendar?.source) {
          setIntegratedEvents((prevEvents) =>
            prevEvents.some((e) => e._id === data.event._id)
              ? prevEvents
              : [...prevEvents, data.event]
          );
        } else {
          setEvents((prevEvents) =>
            prevEvents.some((e) => e._id === data.event._id)
              ? prevEvents
              : [...prevEvents, data.event]
          );
        }
      }
    };
    subscribe(componentId, handleNotification);
    return () => unsubscribe(componentId);
  }, [
    subscribe,
    unsubscribe,
    showNotification,
    allCalendars,
    setEvents,
    setIntegratedEvents,
    componentId,
  ]);
};
