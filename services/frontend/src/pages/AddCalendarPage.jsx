import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNotification } from "../contexts/NotificationContext";
import {
  leaveCalendar,
  getHolidayCalendars,
  subscribeToHolidayCalendar,
} from "../http/calendarApi";
import { fetchCalendars } from "../store/features/calendarsSlice";

export default function AddCalendarPage() {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const userId = useSelector((state) => state.user.userId);
  const otherCalendars = useSelector((state) => state.calendars.otherCalendars);
  const [allHolidayCalendars, setAllHolidayCalendars] = useState([]);
  const [loading, setLoading] = useState(true);

  const subscribedCalendarIds = otherCalendars
    .filter((c) => c.systemCalendar)
    .map((c) => c._id);

  useEffect(() => {
    const loadHolidayCalendars = async () => {
      try {
        const response = await getHolidayCalendars();
        setAllHolidayCalendars(response.data.calendars || []);
      } catch (err) {
        console.error("Failed to load holiday calendars:", err);
      } finally {
        setLoading(false);
      }
    };
    loadHolidayCalendars();
  }, []);

  const handleSubscribe = async (countryCode) => {
    try {
      await subscribeToHolidayCalendar(countryCode);
      dispatch(fetchCalendars(userId));
      showNotification("Subscribed to holiday calendar");
    } catch (err) {
      showNotification("Failed to subscribe");
    }
  };

  const handleUnsubscribe = async (calendarId) => {
    try {
      await leaveCalendar(calendarId);
      dispatch(fetchCalendars(userId));
      showNotification("Unsubscribed from holiday calendar");
    } catch (err) {
      showNotification("Failed to unsubscribe");
    }
  };

  return (
    <section className="ml-40 mt-10 overflow-y-auto h-[calc(100vh-8rem)]">
      <h2 className="text-[#a7a9a8] font-extralight">Subscribe to calendars</h2>

      <div className="mt-6 w-110">
        <h3 className="text-[#767877] text-sm font-extralight mb-3">
          National Holidays
        </h3>

        {loading ? (
          <p className="text-[#5f6160] text-sm">Loading...</p>
        ) : allHolidayCalendars.length === 0 ? (
          <p className="text-[#5f6160] text-sm">
            No holiday calendars available yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {allHolidayCalendars.map((calendar) => {
              const isSubscribed = subscribedCalendarIds.includes(calendar._id);
              return (
                <div
                  key={calendar._id}
                  className="flex items-center justify-between bg-[#282a2c] p-3 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-sm"
                      style={{ backgroundColor: calendar.color || "#f28b82" }}
                    />
                    <span className="text-[#a1a2a3] font-extralight">
                      {calendar.title}
                    </span>
                  </div>
                  {isSubscribed ? (
                    <button
                      onClick={() => handleUnsubscribe(calendar._id)}
                      className="text-[#f28b82] text-sm hover:text-[#e57373] transition-colors"
                    >
                      Unsubscribe
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(calendar.countryCode)}
                      className="text-[#a8c7fa] text-sm hover:text-[#91b0fa] transition-colors"
                    >
                      Subscribe
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
