import { useSelector } from "react-redux";
import { DayView, WeekView, MonthView } from "./CalendarPage/index";

export default function CalendarView() {
  const { visibleSpan } = useSelector((state) => state.calendar);

  if (visibleSpan === "day") {
    return <DayView />;
  }

  if (visibleSpan === "month") {
    return <MonthView />;
  }

  return <WeekView />;
}
