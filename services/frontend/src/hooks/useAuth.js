import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { setUser, clearUser } from "../store/features/userSlice";
import { $authHost } from "../http/index";

export const useAuth = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const restoreUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        dispatch(clearUser());
        return;
      }

      try {
        const userResponse = await $authHost.post("/user/me");
        const userData = userResponse.data;
        dispatch(
          setUser({
            userId: userData._id,
            email: userData.email,
            login: userData.login,
            fullName: userData.fullName,
            photoUrl: userData.photoUrl,
            defaultCalendar: userData.defaultCalendar,
            country: userData.country,
            timezone: userData.timezone,
            confirmed: userData.confirmed,
            googleCalendarSync: userData.googleCalendarSync ?? false,
          })
        );
      } catch (error) {
        console.error("Failed to restore user:", error);
        localStorage.removeItem("token");
        dispatch(clearUser());
      }
    };

    restoreUser();
  }, [dispatch]);
};
