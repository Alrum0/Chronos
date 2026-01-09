import { REGISTER_EMAIL_ROUTE, FORGET_ROUTE } from "../utils/consts";
import LogoIcon from "../assets/Icon/Icon.png";
import GoogleIcon from "../assets/Icon/google-icon.webp";
import ProfileIcon from "../assets/Icon/profile-icon.png";
import CheckIcon from "../assets/Icon/check-icon.svg?react";
import { useNavigate } from "react-router-dom";
import { oathLogin } from "../http/authApi";
import { isSuccessResponse } from "../http/index";
import { useDispatch, useSelector } from "react-redux";
import { setEmail } from "../store/features/EmailSlice";
import { useEffect } from "react";
import { useRef } from "react";
import { fetchUserData } from "../store/features/userSlice";
import { detectUserTimezone } from "../utils/timezones";

export default function LoginEmailPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const email = useSelector((state) => state.email.value);

  const handleClick = () => {
    navigate("/login/password");
  };
  const authRan = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code && !authRan.current) {
      async function fetchData() {
        authRan.current = true;
        const loginResponse = await oathLogin(code, detectUserTimezone());
        if (!isSuccessResponse(loginResponse)) {
          return;
        }
        const { token } = loginResponse.data;
        localStorage.setItem("token", token);
        await dispatch(fetchUserData()).unwrap();
        navigate("/");
      }
      fetchData();
    }
  }, []);

  const googleOauth = () => {
    authRan.current = false;
    const link = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${
      import.meta.env.VITE_GOOGLE_CLIENT_ID
    }&redirect_uri=${
      import.meta.env.VITE_GOOGLE_REDIRECT_URI
    }&response_type=code&scope=openid%20email%20profile%20https://www.googleapis.com/auth/calendar.readonly&access_type=offline&prompt=consent`;
    window.open(link, "_self");
  };

  return (
    <section className="bg-(--color-background) min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="w-full flex flex-col lg:flex-row justify-center items-center gap-8 lg:gap-20 max-w-7xl lg:w-4/5">
        <div className="w-full lg:w-2/5 flex flex-col items-center text-center px-4">
          <img
            src={LogoIcon}
            alt="Logo"
            className="w-24 h-24 sm:w-32 sm:h-32 mb-6"
          />
          <div className="">
            <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-semibold mb-4 lg:overflow-hidden lg:whitespace-nowrap lg:border-r-2 lg:border-white lg:animate-typing-blink">
              Welcome to Chronos
            </h1>
          </div>
          <p className="text-[#9fa1a0] text-base sm:text-lg">
            Organize your tasks and manage your time effectively with Chronos.
            Sign in to access your personalized calendar and task manager.
          </p>
        </div>
        <div className="bg-[#0e0e0e] flex justify-center rounded-4xl p-6 sm:p-8 lg:p-10 w-full lg:w-1/2 max-w-2xl lg:max-w-none">
          <div className="flex flex-col w-full">
            <h1 className="text-white text-2xl sm:text-3xl font-semibold mb-6">
              Sign in
            </h1>
            <div className="flex flex-col gap-1 relative">
              <input
                type="email"
                name="email"
                id="email"
                value={email}
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                placeholder=" "
                onChange={(e) => dispatch(setEmail(e.target.value))}
              />
              <label
                htmlFor="email"
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
                    peer-focus:-translate-y-5 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
              >
                Email address or login
              </label>
            </div>

            {/* <div className='flex justify-center '> */}
            <button
              className="text-white border border-[#7c7c7c] hover:border-white rounded-full px-4 sm:px-6 py-2 cursor-pointer flex items-center justify-center mt-6 gap-2 text-sm sm:text-base"
              onClick={googleOauth}
            >
              <img
                src={GoogleIcon}
                alt="Google Icon"
                className="inline-block mr-2 h-100% w-5 align-middle"
              />
              Continue with Google
            </button>
            {/* </div> */}
            <div className="mt-8">
              <span className="text-[#9fa1a0] text-xs sm:text-sm">
                Another computer? To log in to your account, open an anonymous
                window.{" "}
                <a href="/" className="text-[#a8c7fa] hover:underline">
                  Learn more about the guest mode
                </a>
              </span>
            </div>
            <div className="flex flex-col sm:flex-row justify-end items-center gap-4 sm:gap-8 mt-10">
              <a
                href={REGISTER_EMAIL_ROUTE}
                className="text-[#a8c7fa] text-sm hover:bg-[#141618] px-3 py-2.5 rounded-3xl"
              >
                Create an account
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
