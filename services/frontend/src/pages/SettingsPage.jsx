import { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { updateUserData } from "../store/features/userSlice";
import { useNotification } from "../contexts/NotificationContext";
import axios from "axios";
import { isSuccessResponse } from "../http";
import { useNavigate } from "react-router-dom";
import { TIMEZONES, detectUserTimezone } from "../utils/timezones";

export default function SettingsPage() {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const user = useSelector((state) => state.user);

  const [formData, setFormData] = useState({
    fullName: "",
    login: "",
    country: "",
    timezone: "",
  });

  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);

  const getValidTimezone = (tz) => {
    if (tz && TIMEZONES.some((t) => t.value === tz)) {
      return tz;
    }
    const detected = detectUserTimezone();
    if (TIMEZONES.some((t) => t.value === detected)) {
      return detected;
    }
    return "UTC";
  };

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || "",
        login: user.login || "",
        country: user.country || "",
        timezone: getValidTimezone(user.timezone),
      });
      setSearchTerm(user.country || "");
    }
  }, [user]);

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

        if (user.country) {
          const currentCountry = sortedCountries.find(
            (c) => c.code === user.country
          );
          if (currentCountry) {
            setSelectedCountry(currentCountry);
            setSearchTerm(currentCountry.name);
          }
        }
      } catch (error) {
        console.error("Failed to fetch countries:", error);
      }
    };

    fetchCountries();
  }, [user.country]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
        setIsFocused(false);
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
    setFormData((prev) => ({ ...prev, country: country.code }));
    setIsDropdownOpen(false);
    setIsFocused(false);
  };

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    setIsDropdownOpen(true);
    if (e.target.value === "") {
      setSelectedCountry(null);
      setFormData((prev) => ({ ...prev, country: "" }));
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

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await dispatch(updateUserData(formData)).unwrap();
      showNotification("Profile updated successfully!");
    } catch (error) {
      console.error("Update error:", error);
      showNotification(error || "Failed to update profile");
    } finally {
      setIsLoading(false);
    }
    window.location.reload();
  };

  return (
    <div className="w-full h-full p-6 overflow-y-auto">
      <div className="max-w-2xl space-y-8">
        <div className=" rounded-xl p-6">
          <h1 className="text-(--color-text-primary) text-2xl mb-6 font-extralight">
            Profile settings
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-col gap-1 w-full relative">
              <input
                type="email"
                name="email"
                id="email"
                className="peer border border-[#6e706e] outline-0 px-2 py-2 w-full transition-all duration-200 rounded-sm text-gray-400 bg-[#1a1a1a] cursor-not-allowed"
                placeholder=" "
                value={user.email || ""}
                readOnly
              />
              <label
                htmlFor="email"
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-linear-to-b from-[#131314] to-[#1a1a1a] px-1 pointer-events-none
                  peer-focus:-translate-y-5 peer-focus:scale-85
                  peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
              >
                Email (cannot be changed)
              </label>
            </div>

            <div className="flex flex-col gap-1 w-full relative">
              <input
                type="text"
                name="fullName"
                id="fullName"
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-[#131314]"
                placeholder=" "
                value={formData.fullName}
                onChange={handleFormChange}
                required
              />
              <label
                htmlFor="fullName"
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#131314] px-1 pointer-events-none
                  peer-focus:-translate-y-5 peer-focus:scale-85
                  peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
              >
                Full Name
              </label>
            </div>

            <div className="flex flex-col gap-1 w-full relative">
              <input
                type="text"
                name="login"
                id="login"
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-[#131314]"
                placeholder=" "
                value={formData.login}
                onChange={handleFormChange}
                required
              />
              <label
                htmlFor="login"
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#131314] px-1 pointer-events-none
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
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 pl-10 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-[#131314]"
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
                className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#131314] px-1 pointer-events-none
                  peer-focus:-translate-y-5 peer-focus:scale-85
                  peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
              >
                Country
              </label>

              {isDropdownOpen && filteredCountries.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-[#131314] border border-[#9fa1a0] rounded-sm overflow-hidden z-50 max-h-48 overflow-y-auto">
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

            <div className="flex flex-col gap-1 w-full relative">
              <select
                name="timezone"
                id="timezone"
                className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-[#131314] appearance-none cursor-pointer"
                value={formData.timezone}
                onChange={handleFormChange}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
              <label
                htmlFor="timezone"
                className="absolute -top-3 left-2.5 text-gray-500 text-sm bg-[#131314] px-1 pointer-events-none"
              >
                Timezone
              </label>
              <svg
                className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#9bbcf9] transition-colors"
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-xl p-6">
          <h2 className="text-(--color-text-primary) text-xl font-extralight mb-6">
            Account Settings
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-2 rounded-lg">
              <div>
                <h3 className="text-white font-medium">Change Password</h3>
                <p className="text-gray-400 text-sm">
                  Update your account password
                </p>
              </div>
              <button className="text-[#a8c7fa] hover:text-[#9bbcf9] transition-colors px-4 py-2 border border-[#a8c7fa] rounded-3xl hover:bg-[#a8c7fa] hover:bg-opacity-10">
                Change Password
              </button>
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg">
              <div>
                <h3 className="text-white font-medium">
                  Two-Factor Authentication
                </h3>
                <p className="text-gray-400 text-sm">
                  Add an extra layer of security
                </p>
              </div>
              <button className="text-[#a8c7fa] hover:text-[#9bbcf9] transition-colors px-4 py-2 border border-[#a8c7fa] rounded-3xl hover:bg-[#a8c7fa] hover:bg-opacity-10">
                Enable 2FA
              </button>
            </div>

            <div className="flex items-center justify-between p-2  rounded-lg">
              <div>
                <h3 className="text-red-400 font-medium">Delete Account</h3>
                <p className="text-gray-400 text-sm">
                  Permanently delete your account
                </p>
              </div>
              <button className="text-red-400 hover:text-red-300 transition-colors px-4 py-2 border border-red-400 rounded-3xl hover:bg-red-400 hover:bg-opacity-10">
                Delete Account
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl p-6">
          <h2 className="text-(--color-text-primary) text-xl font-extralight mb-6">
            Preferences
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">Email Notifications</h3>
                <p className="text-gray-400 text-sm">
                  Receive notifications about events
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#a8c7fa]"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-medium">Dark Mode</h3>
                <p className="text-gray-400 text-sm">
                  Toggle between light and dark themes
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  defaultChecked
                />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#a8c7fa]"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
