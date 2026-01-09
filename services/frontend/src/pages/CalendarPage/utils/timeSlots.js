export const SLOT_DURATION_MS = 15 * 60 * 1000;
export const SLOT_HEIGHT_PX = 16;

export const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      const period = hour < 12 ? "AM" : "PM";
      slots.push({
        hour,
        minute,
        time: `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`,
        key: `${hour}-${minute}`,
      });
    }
  }
  return slots;
};

export const timeToSlotIndex = (timeSlots, hour, minute) => {
  return timeSlots.findIndex(
    (slot) => slot.hour === hour && slot.minute === minute
  );
};
