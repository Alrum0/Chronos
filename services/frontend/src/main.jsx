import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

import { MenuProvider } from "./contexts/MenuContext";
import { NotificationProvider } from "./contexts/NotificationContext.jsx";
import { WebSocketProvider } from "./contexts/WebSocketContext.jsx";
import { Provider } from "react-redux";
import { store } from "./store/store.js";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <MenuProvider>
        <NotificationProvider>
          <WebSocketProvider>
            <App />
          </WebSocketProvider>
        </NotificationProvider>
      </MenuProvider>
    </Provider>
  </StrictMode>
);
