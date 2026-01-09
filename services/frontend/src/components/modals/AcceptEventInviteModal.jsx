import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { getInvitedEvent, acceptEventInvitation } from "../../http/eventApi.js";
import { fetchCalendars } from "../../store/features/calendarsSlice.js";
import { fetchUserData } from "../../store/features/userSlice.js";
import { isSuccessResponse } from "../../http/index.js";

import PlusIcon from "../../assets/Icon/plus-icon.svg?react";
import { CALENDAR_ROUTE } from "../../utils/consts.js";

export default function AcceptEventInviteModal() {
  const [title, setTitle] = useState("Loading...");
  const [description, setDescription] = useState("Loading...");
  const [startDate, setStartDate] = useState("Loading...");
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const eventId = location.pathname.split("/")[2];
  const { myCalendars } = useSelector((state) => state.calendars);

  useEffect(() => {
    async function loadUserData() {
      if (!user.isAuthenticated) {
        await dispatch(fetchUserData());
      }
    }
    loadUserData();
  }, []);
  useEffect(() => {
    async function fetchEvent() {
      const eventData = await getInvitedEvent(eventId);
      setTitle(eventData.data.title);
      setDescription(eventData.data.description);
      setStartDate(eventData.data.startDate);
    }
    fetchEvent();
  }, []);

  useEffect(() => {
    async function getCalendars() {
      if (user.userId && myCalendars.length === 0) {
        await dispatch(fetchCalendars(user.userId));
      }
    }
    getCalendars();
  }, [dispatch, user.isAuthenticated, user.userId, myCalendars.length]);

  const acceptInvitation = async () => {
    //TODO : Implement possibility for user to choose calendar
    const calendar = myCalendars.find((c) => c.defaultCalendar);
    try {
      const result = await acceptEventInvitation(eventId, calendar._id);
      if (isSuccessResponse(result)) {
        navigate(CALENDAR_ROUTE);
      }
    } catch (e) {
      console.error("Error accepting invitation:", e);
    }
  };

  const handleClose = () => {
    navigate(CALENDAR_ROUTE);
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 "
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div
          className="bg-[#1e1f20] rounded-3xl p-4 sm:p-6 pt-2 pr-4 max-w-md w-full mx-4 shadow-2xl"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-end items-center">
            <button
              className="hover:bg-[#2a2a2a] transition-colors p-1 rounded-full"
              onClick={handleClose}
            >
              <PlusIcon className="w-6 h-6 text-(--color-text-primary) rotate-45 cursor-pointer " />
            </button>
          </div>
          <h2 className="text-[#a7a9a8] font-extralight text-xl mb-4">
            You are invited to {title}
          </h2>
          <div className="text-[#a7a9a8] font-extralight text-sm space-y-2">
            <div>
              <span className="text-gray-500">Start date:</span>{" "}
              {startDate !== "Loading..." &&
                new Date(startDate).toLocaleString()}
            </div>
            {description && description !== "Loading..." && (
              <div>
                <span className="text-gray-500">Description:</span>{" "}
                {description}
              </div>
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button
              className="flex-1 px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium"
              onClick={acceptInvitation}
            >
              Accept
            </button>
            <button
              className="flex-1 px-6 py-2 text-sm bg-[#2a2a2a] text-[#a7a9a8] rounded-lg hover:bg-[#3a3a3a] transition-colors font-medium"
              onClick={handleClose}
            >
              Decline
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
