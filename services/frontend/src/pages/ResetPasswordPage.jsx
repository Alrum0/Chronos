import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LOGIN_EMAIL_ROUTE } from "../utils/consts";
import LogoIcon from "../assets/Icon/Icon.png";
import CheckIcon from "../assets/Icon/check-icon.svg?react";
import { resetPassword } from "../http/authApi";
import { useNotification } from "../contexts/NotificationContext";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      showNotification(
        "Invalid reset link. Please request a new password reset."
      );
      navigate(LOGIN_EMAIL_ROUTE);
    }
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      showNotification("Passwords do not match");
      return;
    }

    if (newPassword.length < 6) {
      showNotification("Password must be at least 6 characters long");
      return;
    }

    setIsLoading(true);

    try {
      const response = await resetPassword(token, newPassword);

      if (response.status === 200) {
        showNotification(
          "Password reset successfully! Please log in with your new password."
        );
        navigate(LOGIN_EMAIL_ROUTE);
      } else {
        showNotification("Failed to reset password. Please try again.");
      }
    } catch (error) {
      console.error("Reset password error:", error);
      showNotification(
        error.response?.data?.error ||
          "Failed to reset password. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="bg-(--color-background) min-h-screen flex items-center justify-center">
      <div className="w-full flex justify-center gap-20">
        <div className="bg-[#0e0e0e] flex justify-center rounded-4xl p-10 w-1/2">
          <div className="flex-1 flex-col">
            <img src={LogoIcon} alt="Logo icon" className="w-14 h-14 mb-4" />
            <h2 className="text-5xl font-normal mt-16">Reset Password</h2>
            <p className="mt-4 text-(--color-text-primary)">
              Enter your new password below.
            </p>
          </div>
          <div className="flex-1 mt-30">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1 relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="newPassword"
                  id="newPassword"
                  className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-transparent"
                  placeholder=" "
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <label
                  htmlFor="newPassword"
                  className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
                      peer-focus:-translate-y-5 peer-focus:scale-85
                      peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                >
                  New password
                </label>
              </div>

              <div className="flex flex-col gap-1 relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  id="confirmPassword"
                  className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white bg-transparent"
                  placeholder=" "
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <label
                  htmlFor="confirmPassword"
                  className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
                      peer-focus:-translate-y-5 peer-focus:scale-85
                      peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                >
                  Confirm new password
                </label>
              </div>

              <div className="flex gap-6">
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
                         group-hover:opacity-30 ${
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
                        } w-full h-full text-black`}
                      />
                    </div>
                  </div>
                  <span className="text-(--color-text-primary) ml-2">
                    Show password
                  </span>
                </label>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
