export const getCalendarColor = (allCalendars, calendarId) => {
  const calendar = allCalendars.find((cal) => cal._id === calendarId);
  return calendar?.color || "#a8c7fa";
};

export const getCalendarName = (allCalendars, calendarId) => {
  const calendar = allCalendars.find((cal) => cal._id === calendarId);
  return calendar?.title || "My Calendar";
};

export const eventsOverlap = (event1, event2) => {
  const start1 = new Date(event1.startDate);
  const end1 = new Date(event1.endDate);
  const start2 = new Date(event2.startDate);
  const end2 = new Date(event2.endDate);

  return start1 < end2 && start2 < end1;
};

export const assignEventColumns = (dayEvents) => {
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
