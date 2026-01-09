import { SLOT_DURATION_MS, SLOT_HEIGHT_PX } from "./utils/timeSlots";
import { getCalendarColor } from "./utils/eventUtils";

export default function EventCard({
  event,
  allCalendars,
  columnInfo = { column: 0, totalColumns: 1 },
  resizingPreview,
  resizingStateRef,
  draggingEvent,
  justResizedRef,
  lastEventClickRef,
  onEventClick,
  onResizeMouseDown,
  onDragStart,
  onDragEnd,
  baseDate,
  slotTime,
  userEvents = [],
}) {
  const eventStart = new Date(event.startDate);
  const eventEnd = new Date(event.endDate);

  const isResizingCurrent = resizingPreview?._id === event._id;
  const displayStart = isResizingCurrent
    ? new Date(resizingPreview.startDate)
    : eventStart;
  const displayEnd = isResizingCurrent
    ? new Date(resizingPreview.endDate)
    : eventEnd;

  const isDuplicatePeopleEvent =
    event.isPeopleEvent && userEvents.some((e) => e._id === event._id);

  const slotTimeMs = slotTime ? slotTime.getTime() : displayStart.getTime();
  const minutesFromSlotStart =
    (displayStart.getTime() - slotTimeMs) / (60 * 1000);
  const topOffsetFromStart = Math.max(
    0,
    (minutesFromSlotStart / 15) * SLOT_HEIGHT_PX
  );

  const durationMs = displayEnd.getTime() - displayStart.getTime();
  const durationMinutes = durationMs / (60 * 1000);
  const heightPx = (durationMinutes / 15) * SLOT_HEIGHT_PX;

  const topOffset = topOffsetFromStart;

  const eventColor =
    event.color ||
    getCalendarColor(allCalendars, event.calendarId) ||
    "#a8c7fa";

  const widthPercent = 100 / columnInfo.totalColumns;
  const leftPercent = columnInfo.column * widthPercent;

  const handleClick = (e) => {
    e.stopPropagation();
    if (justResizedRef.current) {
      justResizedRef.current = false;
      return;
    }
    if (resizingStateRef.current || resizingPreview?._id === event._id) {
      return;
    }
    const now = Date.now();
    if (
      lastEventClickRef.current.id === event._id &&
      now - lastEventClickRef.current.timestamp < 600
    ) {
      return;
    }
    lastEventClickRef.current = {
      id: event._id,
      timestamp: now,
    };
    onEventClick(event, eventColor);
  };

  const handleDragStart = (e) => {
    if (!event.source && event._id) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickY = e.clientY - rect.top;
      const clickOffsetSlots = Math.floor(clickY / SLOT_HEIGHT_PX);
      onDragStart(event, clickOffsetSlots);
      e.dataTransfer.effectAllowed = "move";
    } else {
      e.preventDefault();
    }
  };

  return (
    <div
      draggable={!event.source && !!event._id && !event.isPeopleEvent}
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
          event.source || !event._id || event.isPeopleEvent
            ? "pointer"
            : "move",
        border: isResizingCurrent
          ? `2px dashed ${eventColor}`
          : event.isPeopleEvent
          ? `2px dashed ${eventColor}`
          : "none",
      }}
      onClick={handleClick}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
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
      {!event.source && event._id && !event.isPeopleEvent && (
        <div
          className="absolute -top-1 left-0 right-0 h-2 cursor-n-resize opacity-0 group-hover:opacity-100"
          onMouseDown={(resizeEvent) =>
            onResizeMouseDown(resizeEvent, event, "top")
          }
        />
      )}
      <div
        className="truncate font-medium px-0.5"
        style={{
          fontSize: columnInfo.totalColumns > 2 ? "10px" : "12px",
          color: event.isPeopleEvent ? eventColor : "#1e1f20",
        }}
      >
        {event.title || "No title"}
      </div>
      {heightPx > 24 && (
        <div
          className="opacity-90 px-0.5 absolute bottom-1 right-1"
          style={{
            fontSize: "10px",
            color: event.isPeopleEvent ? eventColor : "#1e1f20",
          }}
        >
          {displayStart.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
          {" - "}
          {displayEnd.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
        </div>
      )}

      {!event.source && event._id && !event.isPeopleEvent && (
        <div
          className="absolute -bottom-1 left-0 right-0 h-2 cursor-s-resize opacity-0 group-hover:opacity-100"
          onMouseDown={(resizeEvent) =>
            onResizeMouseDown(resizeEvent, event, "bottom")
          }
        />
      )}
    </div>
  );
}
