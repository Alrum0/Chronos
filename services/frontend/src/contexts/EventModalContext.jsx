import { createContext, useContext, useState } from "react";

const EventModalContext = createContext();

export function EventModalProvider({ children }) {
  const [showModal, setShowModal] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState(null);

  const openModal = (timeRange = null) => {
    setSelectedTimeRange(timeRange);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedTimeRange(null);
  };

  return (
    <EventModalContext.Provider
      value={{
        showModal,
        selectedTimeRange,
        openModal,
        closeModal,
      }}
    >
      {children}
    </EventModalContext.Provider>
  );
}

export function useEventModal() {
  const context = useContext(EventModalContext);
  if (!context) {
    throw new Error("useEventModal must be used within EventModalProvider");
  }
  return context;
}
