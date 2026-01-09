import LogoIcon from "../../assets/Icon/Icon.png";
import CheckIcon from "../../assets/Icon/check-icon.svg?react";

import { useState } from "react";
import { registration } from "../../http/authApi";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { LOGIN_EMAIL_ROUTE } from "../../utils/consts";
import { useNotification } from "../../contexts/NotificationContext";
import {
  setPassword,
  setConfirmPassword,
  clearRegisterState,
} from "../../store/features/registerSlice";
import { isSuccessResponse } from "../../http/index";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const {
    login,
    fullName,
    email,
    password,
    confirmPassword,
    country,
    timezone,
  } = useSelector((state) => state.register);

  const handleClick = async () => {
    try {
      const response = await registration(
        login,
        fullName,
        email,
        password,
        confirmPassword,
        country,
        timezone
      );

      if (isSuccessResponse(response)) {
        setSuccess(true);
        dispatch(clearRegisterState());
      }
    } catch (error) {
      showNotification(
        error.response?.data?.error || "Registration failed. Please try again."
      );
    }
  };

  return (
    <>
      {!success ? (
        <section className="bg-(--color-background) min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8">
          <div className="w-full flex justify-center max-w-7xl">
            <div className="bg-[#0e0e0e] flex flex-col justify-between rounded-4xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 w-full lg:w-4/5 min-h-96">
              <div className="flex flex-col lg:flex-row flex-1">
                <div className="flex flex-col flex-1 justify-start mb-6 lg:mb-0">
                  <div className="-ml-2">
                    <img
                      src={LogoIcon}
                      alt="Logo icon"
                      className="w-16 h-16 sm:w-20 sm:h-20 mb-4"
                    />
                  </div>
                  <h1 className="text-[#e3e3e3] text-3xl sm:text-4xl lg:text-5xl mt-1">
                    Create a strong password
                  </h1>
                  <p className="text-[#e3e3e3] mt-4 text-sm sm:text-base">
                    Create a strong password with a mix of letters, numbers and
                    symbols
                  </p>
                </div>

                <div className="flex flex-1 w-full items-center lg:mt-19 lg:px-4">
                  <div className="w-full flex-col flex gap-6">
                    <div className="flex flex-col gap-1 w-full relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        id="password"
                        className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                        placeholder=" "
                        onChange={(e) => dispatch(setPassword(e.target.value))}
                      />
                      <label
                        htmlFor="password"
                        className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
            peer-focus:-translate-y-5 peer-focus:scale-85
            peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                      >
                        Password
                      </label>
                    </div>
                    <div className="flex flex-col gap-1 w-full relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="confirmPassword"
                        id="confirmPassword"
                        className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                        placeholder=" "
                        onChange={(e) =>
                          dispatch(setConfirmPassword(e.target.value))
                        }
                      />
                      <label
                        htmlFor="confirmPassword"
                        className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
            peer-focus:-translate-y-5 peer-focus:scale-85
            peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                      >
                        Confirm password
                      </label>
                    </div>
                    <div className=" flex justify-between items-center">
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
                                         showPassword
                                           ? "bg-[#243153]"
                                           : "bg-[#34373a]"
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
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-4 px-0 sm:px-4 pb-4">
                <button
                  className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer w-full sm:w-auto"
                  onClick={handleClick}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-(--color-background) min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8">
          <div className="w-full flex justify-center max-w-md">
            <div className="bg-[rgb(14,14,14)] flex justify-center rounded-4xl p-6 sm:p-8 lg:p-10 w-full">
              <div className="flex flex-col items-center justify-center text-center">
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Registration Successful
                </h2>
                <span className="text-(--color-text-primary) mt-2 text-sm sm:text-base">
                  Email verification link has been sent to your email address.
                </span>
                <button className="mt-6 sm:mt-10 w-full sm:w-auto">
                  <span
                    className="block px-6 sm:px-8 py-3 sm:py-4 bg-[#a8c7fa] text-[#365694] font-medium rounded-full hover:bg-[#91b0fa] transition-colors duration-200"
                    onClick={() => navigate(LOGIN_EMAIL_ROUTE)}
                  >
                    Go to Login
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
