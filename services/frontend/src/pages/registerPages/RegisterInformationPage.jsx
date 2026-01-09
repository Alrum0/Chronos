import LogoIcon from "../../assets/Icon/Icon.png";

import axios from "axios";
import { REGISTER_PASSWORD_ROUTE } from "../../utils/consts";
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import {
  setLogin,
  setCountry,
  setFullName,
  setTimezone,
} from "../../store/features/registerSlice";
import { detectUserTimezone } from "../../utils/timezones";

import { isSuccessResponse } from "../../http";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef(null);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(setTimezone(detectUserTimezone()));
  }, [dispatch]);

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await axios.get(
          "https://restcountries.com/v3.1/all?fields=name,cca2,flags"
        );
        if (!isSuccessResponse(response)) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = response.data;

        if (!Array.isArray(data)) {
          throw new Error("API did not return an array");
        }

        const sortedCountries = data
          .map((country) => ({
            name: country.name.common,
            code: country.cca2,
            flag: country.flags.svg || country.flags.png,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setCountries(sortedCountries);
      } catch (error) {
        console.error("Failed to fetch countries:", error);
      }
    };

    fetchCountries();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCountries = countries
    .filter((country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .slice(0, 4);

  const handleCountrySelect = (country) => {
    setSelectedCountry(country);
    setSearchTerm(country.name);
    setIsDropdownOpen(false);
    setIsFocused(false);
    dispatch(setCountry(country.code));
  };

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    setIsDropdownOpen(true);
    if (e.target.value === "") {
      setSelectedCountry(null);
    }
  };

  const handleInputFocus = () => {
    setIsFocused(true);
    setIsDropdownOpen(true);
  };

  const handleInputBlur = () => {
    setTimeout(() => {
      setIsFocused(false);
      setIsDropdownOpen(false);
    }, 200);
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
                  General information
                </h1>
                <p className="text-[#e3e3e3] mt-4 text-sm sm:text-base">
                  Enter your full name and a username for your account
                </p>
              </div>

              <div className="flex flex-1 w-full items-center lg:mt-5 lg:px-4">
                <div className="w-full flex-col flex gap-5">
                  <div className="flex flex-col gap-1 w-full relative">
                    <input
                      type="text"
                      name="FullName"
                      id="FullName"
                      className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                      placeholder=" "
                      onChange={(e) => dispatch(setFullName(e.target.value))}
                    />
                    <label
                      htmlFor="FullName"
                      className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
            peer-focus:-translate-y-5 peer-focus:scale-85
            peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                    >
                      Full Name
                    </label>
                  </div>

                  <div className="flex flex-col gap-1 w-full relative">
                    <input
                      type="text"
                      name="username"
                      id="username"
                      className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                      placeholder=" "
                      onChange={(e) => dispatch(setLogin(e.target.value))}
                    />
                    <label
                      htmlFor="username"
                      className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
            peer-focus:-translate-y-5 peer-focus:scale-85
            peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                    >
                      Username
                    </label>
                  </div>

                  <div
                    className="flex flex-col gap-1 w-full relative"
                    ref={dropdownRef}
                  >
                    <input
                      type="text"
                      name="country"
                      id="country"
                      className="peer border border-[#9fa1a0] outline-0 px-2 py-2 pl-10 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                      placeholder=" "
                      value={searchTerm}
                      onChange={handleInputChange}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                    />
                    {selectedCountry && (
                      <img
                        src={selectedCountry.flag}
                        alt={selectedCountry.name}
                        className="w-6 h-4 object-cover absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                    )}
                    <label
                      htmlFor="country"
                      className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
            peer-focus:-translate-y-5 peer-focus:scale-85
            peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                    >
                      Country
                    </label>

                    {isDropdownOpen && filteredCountries.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-[#0e0e0e] border border-[#9fa1a0] rounded-sm overflow-hidden z-50">
                        {filteredCountries.map((country) => (
                          <div
                            key={country.code}
                            className="px-3 py-2 hover:bg-[#2a2a2a] cursor-pointer flex items-center gap-2 text-white"
                            onMouseDown={() => handleCountrySelect(country)}
                          >
                            <img
                              src={country.flag}
                              alt={country.name}
                              className="w-6 h-4 object-cover"
                            />
                            <span>{country.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-4 px-0 sm:px-4 pb-4">
              <button
                className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer w-full sm:w-auto"
                onClick={() => navigate(REGISTER_PASSWORD_ROUTE)}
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
