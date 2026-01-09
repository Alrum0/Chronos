import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
} from "react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";

const WebSocketContext = createContext();

export function WebSocketProvider({ children }) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const listenersRef = useRef(new Map());
  const user = useSelector((state) => state.user);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token || !user?.userId) {
      return;
    }

    if (socketRef.current) {
      return;
    }

    const socketUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

    const socket = io(socketUrl, {
      auth: { token },
      transports: ["polling", "websocket"],
    });

    socket.on("connect", () => {
      setIsConnected(true);
    });

    socket.on("disconnect", (reason) => {
      setIsConnected(false);
    });

    socket.on("connect_error", (err) => {});

    socket.on("conn", (data) => {
      if (data.message === "invalid token") {
        socket.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
    });

    socket.on("notification", (data) => {
      listenersRef.current.forEach((callback) => {
        callback(data);
      });
    });

    socketRef.current = socket;

    return () => {};
  }, [user?.userId]);

  const subscribe = useCallback((key, callback) => {
    listenersRef.current.set(key, callback);
    return () => listenersRef.current.delete(key);
  }, []);

  const unsubscribe = useCallback((key) => {
    listenersRef.current.delete(key);
  }, []);

  return (
    <WebSocketContext.Provider value={{ isConnected, subscribe, unsubscribe }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export const useWebSocket = () => useContext(WebSocketContext);
