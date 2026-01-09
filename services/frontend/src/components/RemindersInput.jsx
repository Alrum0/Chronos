import PlusIcon from "../assets/Icon/plus-icon.svg?react";

const REMINDER_OPTIONS = [
  { value: 0, label: "At time of event" },
  { value: 5, label: "5 minutes before" },
  { value: 10, label: "10 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 2880, label: "2 days before" },
  { value: 10080, label: "1 week before" },
];

export const DEFAULT_REMINDERS = [0, 15];

export default function RemindersInput({
  reminders,
  setReminders,
  disabled = false,
  maxReminders = 5,
  variant = "default",
}) {
  const handleChange = (index, value) => {
    const newReminders = [...reminders];
    newReminders[index] = parseInt(value);
    setReminders(newReminders);
  };

  const handleRemove = (index) => {
    setReminders(reminders.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    setReminders([...reminders, 15]);
  };

  if (variant === "edit") {
    return (
      <div className="flex-1 space-y-2">
        <span className="text-gray-400 text-sm">Reminders</span>
        {reminders.map((reminder, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              disabled={disabled}
              value={reminder}
              onChange={(e) => handleChange(index, e.target.value)}
              className="bg-[#2a2a2a] text-white px-3 py-2 rounded-lg text-sm border border-[#3a3a3a] hover:border-[#a8c7fa] focus:border-[#a8c7fa] focus:outline-none"
            >
              {REMINDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {!disabled && reminders.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="text-gray-400 hover:text-red-400 transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        ))}
        {!disabled && reminders.length < maxReminders && (
          <button
            type="button"
            onClick={handleAdd}
            className="text-sm text-[#a8c7fa] hover:underline"
          >
            Add reminder
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1">
      <div className="space-y-2">
        {reminders.map((reminder, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              disabled={disabled}
              value={reminder}
              onChange={(e) => handleChange(index, e.target.value)}
              className="px-3 py-1.5 rounded text-sm text-[#e8eaed] bg-[#282a2c] border border-[#3c4043] focus:border-[#a8c7fa] outline-none"
            >
              {REMINDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {!disabled && reminders.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="text-gray-400 hover:text-white"
              >
                <PlusIcon className="w-4 h-4 rotate-45" />
              </button>
            )}
          </div>
        ))}
      </div>
      {!disabled && reminders.length < maxReminders && (
        <button
          type="button"
          onClick={handleAdd}
          className="mt-2 text-sm text-[#a8c7fa] hover:underline"
        >
          Add reminder
        </button>
      )}
    </div>
  );
}
