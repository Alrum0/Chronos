import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FORGET_ROUTE, CALENDAR_ROUTE } from "../utils/consts";
import LogoIcon from "../assets/Icon/Icon.png";
import ProfileIcon from "../assets/Icon/profile-icon.png";
import CheckIcon from "../assets/Icon/check-icon.svg?react";
import { isSuccessResponse } from "../http/index";
import { clearEmail } from "../store/features/EmailSlice";
import { fetchUserData } from "../store/features/userSlice";
import { login } from "../http/authApi";
import { useNotification } from "../contexts/NotificationContext";
import { useEffect } from "react";

export default function LoginPasswordPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const emailFromStore = useSelector((state) => state.email.value);

  const [email, setEmail] = useState(emailFromStore || "");
  const { showNotification } = useNotification();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const loginName = emailFromStore;

  useEffect(() => {
    if (emailFromStore) {
      setEmail(emailFromStore);
    }
  }, [emailFromStore]);

  const handleClick = async () => {
    try {
      const response = await login(loginName, password);

      if (isSuccessResponse(response)) {
        const { token } = response.data;
        dispatch(clearEmail());

        localStorage.setItem("token", token);
        await dispatch(fetchUserData()).unwrap();

        navigate(CALENDAR_ROUTE);
      } else {
        showNotification("Invalid credentials");
      }
    } catch (error) {
      console.error("Login error:", error);
      showNotification(
        error.response?.data?.error || "Login failed. Please try again."
      );
    }
  };

  return (
    <section className="bg-(--color-background) min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="w-full flex justify-center max-w-6xl">
        <div className="bg-[#0e0e0e] flex flex-col lg:flex-row justify-center rounded-4xl p-6 sm:p-8 lg:p-10 w-full lg:w-4/5 lg:min-w-[900px]">
          <div className="flex-1 flex-col mb-8 lg:mb-0">
            <img
              src={LogoIcon}
              alt="Logo icon"
              className="w-12 h-12 sm:w-14 sm:h-14 mb-4"
            />
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-normal">
              Welcome!
            </h2>
            <div className="mt-6 text-(--color-text-primary) border border-[#6e706e] pl-1 pr-2 py-1 rounded-full w-fit flex items-center gap-2 hover:bg-[#1a1a1a] transition-colors max-w-full">
              <img src={ProfileIcon} alt="Profile icon" className="shrink-0" />
              <span className="truncate">{email}</span>
            </div>
          </div>
          <div className="flex-1 lg:mt-30">
            <div className="flex flex-col gap-1 mt-4 relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label
                htmlFor="password"
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
                    peer-focus:-translate-y-5 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
              >
                Enter your password
              </label>
            </div>
            <div className="mt-3 flex justify-between items-center">
              <label className="flex items-center gap-2 cursor-pointer relative group">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={() => setShowPassword(!showPassword)}
                  className="hidden peer"
                />

                <div className="relative">
                  <span
                    className={`absolute -inset-3 rounded-full bg-[#2e2f30] opacity-0 
                       transition-color duration-400
                       pointer-events-none
                       group-hover:opacity-30  ${
                         showPassword ? "bg-[#243153]" : "bg-[#34373a]"
                       }`}
                  />
                  <div
                    className={`relative w-4.5 h-4.5 rounded-xs transition-colors duration-300 ${
                      showPassword
                        ? "bg-[#a8c7fa]"
                        : "bg-transparent border-2 border-white"
                    }`}
                  >
                    <CheckIcon
                      className={`${
                        showPassword ? "block" : "hidden"
                      }  w-full h-full text-black`}
                    />
                  </div>
                </div>
                <span className="text-(--color-text-primary) ml-2 text-sm sm:text-base">
                  Show password
                </span>
              </label>
            </div>
            <div className="flex flex-col sm:flex-row justify-end mt-10 items-center gap-4 sm:gap-8">
              <a
                href={FORGET_ROUTE}
                className="text-[#a8c7fa] text-sm hover:bg-[#141618] px-3 py-2.5 rounded-3xl"
              >
                Forgot password?
              </a>
              <button
                className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer w-full sm:w-auto"
                onClick={handleClick}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
