import { useMenu } from "../contexts/MenuContext";
import { useLocation } from "react-router-dom";
import { EventModalProvider } from "../contexts/EventModalContext";

import AppRouter from "./AppRouter";
import Header from "./Header";
import ProtectedRoute from "../contexts/ProtectedRoute";
import AcceptEventInviteModal from "./modals/AcceptEventInviteModal";
import AcceptCalendarInviteModal from "./modals/AcceptCalendarInviteModal";

export default function LayoutWithHeader() {
  const { isOpen } = useMenu();
  const location = useLocation();

  const fullscreenRoutes = ["/calendar"];
  const isFullscreen = fullscreenRoutes.includes(location.pathname);
  const isSettings = location.pathname.includes("/settings");

  const isEventInvite = /^\/event\/[^/]+\/invite$/.test(location.pathname);
  const isCalendarInvite = /^\/calendar\/[^/]+\/invite$/.test(
    location.pathname
  );

  return (
    <EventModalProvider>
      <div className={`min-h-screen ${isSettings ? "bg-[#131314]" : ""}`}>
        <Header />
        <main
          className={`fixed top-18 bottom-4 right-4 transition-all duration-300 ease-in-out ${
            isOpen ? "left-62" : "left-0"
          }`}
        >
          <ProtectedRoute>
            {isFullscreen || isSettings ? (
              <AppRouter />
            ) : (
              <div className="flex justify-center">
                <AppRouter />
              </div>
            )}
          </ProtectedRoute>
        </main>

        {/* {isEventInvite && <AcceptEventInviteModal />} */}
        {isEventInvite && <AcceptCalendarInviteModal />}
      </div>
    </EventModalProvider>
  );
}
