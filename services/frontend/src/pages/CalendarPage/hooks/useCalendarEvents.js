import { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { getEvents } from "../../../http/eventApi";
import { getTasks } from "../../../http/tasksApi";
import { setTasks } from "../../../store/features/tasksSlice";
import { isSuccessResponse } from "../../../http";
import {
  fetchCalendars,
  fetchIntegratedCalendars,
} from "../../../store/features/calendarsSlice";

export const useCalendarEvents = (startDate, endDate) => {
  const dispatch = useDispatch();
  const { myCalendars, otherCalendars, integratedCalendars } = useSelector(
    (state) => state.calendars
  );
  const user = useSelector((state) => state.user);
  const googleSyncEnabled = useSelector(
    (state) => state.user.googleCalendarSync
  );
  const peopleEvents = useSelector((state) => state.peopleEvents?.events || []);

  const [events, setEvents] = useState([]);
  const [integratedEvents, setIntegratedEvents] = useState([]);
  const fetchedEvents = useRef(false);

  const allCalendars = googleSyncEnabled
    ? [...myCalendars, ...otherCalendars, ...integratedCalendars]
    : [...myCalendars, ...otherCalendars];

  useEffect(() => {
    async function fetchAllCalendars() {
      if (
        user?._id &&
        myCalendars.length === 0 &&
        otherCalendars.length === 0
      ) {
        await Promise.all([
          dispatch(fetchIntegratedCalendars(user._id)),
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
    async function LoadEvents() {
      try {
        if (
          !startDate ||
          !endDate ||
          allCalendars.filter((c) => !c.source).length === 0 ||
          events.length > 0 ||
          (events.length == 0 && fetchedEvents.current)
        )
          return;
        fetchedEvents.current = true;

        const eventList = await getEvents(
          allCalendars
            .filter((cal) => cal.source === undefined && cal._id)
            .map((cal) => cal._id),
          startDate,
          endDate
        );
        setEvents(eventList);
      } catch (e) {
        console.error("Failed to load events:", e);
      }
    }
    LoadEvents();
  }, [allCalendars, startDate, endDate, events.length]);

  useEffect(() => {
    async function LoadIntegratedEvents() {
      if (!googleSyncEnabled) return;
      if (allCalendars.length === 0 || integratedEvents.length > 0) return;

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
    startDate,
    endDate,
    integratedEvents.length,
    googleSyncEnabled,
  ]);

  useEffect(() => {
    if (!googleSyncEnabled) {
      setIntegratedEvents([]);
    }
  }, [googleSyncEnabled]);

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
    setEvents([]);
    setIntegratedEvents([]);
    fetchedEvents.current = false;
  }, [startDate, endDate]);

  return {
    events,
    setEvents,
    integratedEvents,
    setIntegratedEvents,
    peopleEvents,
    allCalendars,
  };
};
