import { createContext, useContext, useState, useEffect, useRef } from "react";
import NotificationToast from "../components/Notification";

const NotificationContext = createContext();

const NOTIFICATION_SOUND_URL =
  "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleTA3markup_fixdoublenoise";

export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (
      "Notification" in window &&
      window.Notification.permission === "default"
    ) {
      window.Notification.requestPermission();
    }
  }, []);

  const playNotificationSound = () => {
    try {
      const audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.5
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn("Could not play notification sound:", error);
    }
  };

  const showDesktopNotification = (title, body, icon) => {
    if (
      "Notification" in window &&
      window.Notification.permission === "granted"
    ) {
      try {
        const desktopNotif = new window.Notification(title, {
          body,
          icon: icon || "/favicon.ico",
          tag: "chronos-reminder",
          requireInteraction: false,
        });

        setTimeout(() => desktopNotif.close(), 5000);

        desktopNotif.onclick = () => {
          window.focus();
          desktopNotif.close();
        };
      } catch (error) {
        console.warn("Could not show desktop notification:", error);
      }
    }
  };

  const showNotification = (message) => {
    const id = Date.now();

    setNotification((prev) => {
      if (prev) {
        return { ...prev, isOpen: false };
      }
      return { id, message, isOpen: true };
    });

    setTimeout(() => {
      setNotification({ id, message, isOpen: true });
      setTimeout(() => {
        setNotification((prev) =>
          prev && prev.id === id ? { ...prev, isOpen: false } : prev
        );
      }, 3000);
    }, 300);
  };

  const showReminderNotification = (event, reminderMinutes) => {
    const eventTitle = event?.title || "Upcoming event";
    let timeText = "";

    if (reminderMinutes === 0) {
      timeText = "starting now";
    } else if (reminderMinutes < 60) {
      timeText = `in ${reminderMinutes} minute${
        reminderMinutes > 1 ? "s" : ""
      }`;
    } else if (reminderMinutes < 1440) {
      const hours = Math.floor(reminderMinutes / 60);
      timeText = `in ${hours} hour${hours > 1 ? "s" : ""}`;
    } else {
      const days = Math.floor(reminderMinutes / 1440);
      timeText = `in ${days} day${days > 1 ? "s" : ""}`;
    }

    const message = `Reminder: "${eventTitle}" ${timeText}`;

    playNotificationSound();

    showNotification(message);

    showDesktopNotification(
      "Event Reminder",
      `${eventTitle} ${timeText}`,
      null
    );
  };

  const closeNotification = (id) => {
    setNotification((prev) =>
      prev && prev.id === id ? { ...prev, isOpen: false } : prev
    );
  };

  return (
    <NotificationContext.Provider
      value={{ showNotification, showReminderNotification }}
    >
      {children}
      {notification && (
        <NotificationToast
          key={notification.id}
          message={notification.message}
          isOpen={notification.isOpen}
          onClose={() => closeNotification(notification.id)}
        />
      )}
    </NotificationContext.Provider>
  );
}

export const useNotification = () => useContext(NotificationContext);
