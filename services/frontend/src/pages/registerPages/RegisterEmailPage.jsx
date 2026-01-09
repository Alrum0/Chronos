import LogoIcon from "../../assets/Icon/Icon.png";

import { useNavigate } from "react-router-dom";
import { REGISTER_INFORMATION_ROUTE } from "../../utils/consts";
import { useDispatch } from "react-redux";
import { setEmail } from "../../store/features/registerSlice";
import { useNotification } from "../../contexts/NotificationContext";
import { useState } from "react";

export default function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showNotification } = useNotification();

  const handleNext = () => {
    navigate(REGISTER_INFORMATION_ROUTE);
  };
  return (
    <>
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
                  Use an email address
                </h1>
                <p className="text-[#e3e3e3] mt-4 text-sm sm:text-base">
                  Enter any email address you own to create a Chronos Account
                </p>
              </div>

              <div className="flex flex-1 w-full items-center lg:mt-5 lg:px-4">
                <div className="w-full flex-col flex">
                  <div className="flex flex-col gap-1 w-full relative">
                    <input
                      type="text"
                      name="email"
                      id="email"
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
                      Email
                    </label>
                  </div>
                  <span className="mt-2 text-[#e3e3e3] text-xs sm:text-sm font-extralight">
                    We'll confirm this belongs to you with email
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-4 px-0 sm:px-4 pb-4">
              <button
                className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer w-full sm:w-auto"
                onClick={handleNext}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
