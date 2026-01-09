import { useEffect, useState } from "react";
import {
  getInvitedCalendar,
  acceptCalendarInvitation,
} from "../http/calendarApi.js";
import { useSelector, useDispatch } from "react-redux";
import { fetchUserData } from "../store/features/userSlice.js";
import { isSuccessResponse } from "../http/index.js";
import { useNavigate, useParams } from "react-router-dom";
import { CALENDAR_ROUTE } from "../utils/consts.js";

export default function AcceptCalendarInvite() {
  const [title, setTitle] = useState("Loading...");
  const [description, setDescription] = useState("Loading...");
  const navigate = useNavigate();
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const { id: calendarId } = useParams();

  useEffect(() => {
    async function loadUserData() {
      if (!user.isAuthenticated) {
        await dispatch(fetchUserData());
      }
    }
    loadUserData();
  }, []);

  useEffect(() => {
    async function fetchCalendar() {
      try {
        const calendarData = await getInvitedCalendar(calendarId);
        setTitle(calendarData.data.title);
        setDescription(calendarData.data.description);
      } catch (e) {
        console.error("Error fetching invited calendar:", e);
        setTitle("Error loading calendar");
        setDescription("Please check the link and try again.");
      }
    }
    if (calendarId) {
      fetchCalendar();
    }
  }, [calendarId]);

  const acceptInvitation = async () => {
    try {
      const result = await acceptCalendarInvitation(calendarId);
      if (isSuccessResponse(result)) {
        window.location.href = CALENDAR_ROUTE;
      }
    } catch (e) {
      console.error("Error accepting invitation:", e);
    }
  };

  return (
    <div className="ml-40 mt-10">
      <h2 className="text-[#a7a9a8] font-extralight">
        You are invited to {title}
      </h2>
      <div className="text-[#a7a9a8] font-extralight">
        {description && (
          <>
            <br />
            Description: {description}
          </>
        )}
      </div>
      <button
        className="mt-4 px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium"
        onClick={acceptInvitation}
      >
        Accept
      </button>
    </div>
  );
}
