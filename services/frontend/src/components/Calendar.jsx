import Chevron from "../assets/Icon/chevron.svg?react";
import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  nextMonth,
  prevMonth,
  selectDate,
} from "../store/features/calendarSlice";
import { selectEnabledCalendars } from "../store/features/calendarsSlice";

export default function Calendar() {
  const dispatch = useAppDispatch();

  const selectedDate = useAppSelector((state) => state.calendar.selectedDate);
  const visibleMonth = useAppSelector((state) => state.calendar.visibleMonth);
  const currentDate = useAppSelector((state) => state.calendar.currentDate);

  const enabledCalendars = useAppSelector(selectEnabledCalendars);

  const [year, month] = visibleMonth.split("-").map(Number);

  const today = new Date(currentDate);

  const { monthTitle, days } = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const totalDays = lastDay.getDate();

    const firstDayIndex = (firstDay.getDay() + 6) % 7;
    const lastDayIndex = (lastDay.getDay() + 6) % 7;

    const prevMonthLastDay = new Date(year, month - 1, 0).getDate();

    const monthTitle = firstDay.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const calendar = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;

      calendar.push(
        <div
          key={`p-${day}`}
          className="text-center text-(--color-text-primary) opacity-20 p-1"
        >
          {day}
        </div>
      );
    }

    for (let i = 1; i <= totalDays; i++) {
      const fullDate = `${year}-${String(month).padStart(2, "0")}-${String(
        i
      ).padStart(2, "0")}`;
      const d = new Date(fullDate);

      const isToday = d.toDateString() === today.toDateString();
      const isSelected = selectedDate === fullDate;

      calendar.push(
        <button
          key={`d-${i}`}
          onClick={() => dispatch(selectDate(fullDate))}
          className={`
            text-center w-7 h-7 rounded-full flex items-center justify-center p-1 transition duration-200
            ${isSelected ? "bg-[#184a77] text-white" : ""}
            ${
              isToday && !isSelected
                ? "bg-[#a8c7fa] text-[#354c77]"
                : !isSelected
                ? "text-(--color-text-primary) hover:bg-[#2b2b2b]"
                : ""
            }
          `}
        >
          {i}
        </button>
      );
    }

    const remaining = 6 - lastDayIndex;
    for (let i = 1; i <= remaining; i++) {
      calendar.push(
        <div
          key={`n-${i}`}
          className="text-center text-(--color-text-primary) opacity-20 p-1"
        >
          {i}
        </div>
      );
    }

    return { monthTitle, days: calendar };
  }, [year, month, selectedDate, currentDate]);

  return (
    <div className="w-full flex flex-col p-1 rounded-[10px]">
      <div className="flex justify-between items-center p-1">
        <div className="text-(--color-text-primary) font-medium text-[14px]">
          {monthTitle}
        </div>

        <div className="flex gap-2">
          <button
            className="rounded-full w-7 h-7 flex items-center justify-center hover:bg-[#2b2b2b]"
            onClick={() => dispatch(prevMonth())}
          >
            <Chevron className="rotate-180 w-4 h-4 text-(--color-text-primary)" />
          </button>

          <button
            className="rounded-full w-7 h-7 flex items-center justify-center hover:bg-[#2b2b2b]"
            onClick={() => dispatch(nextMonth())}
          >
            <Chevron className="w-4 h-4 text-(--color-text-primary)" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-xs mb-2">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div
            key={d}
            className="text-center text-(--color-text-primary) font-medium"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-sm">{days}</div>
    </div>
  );
}
