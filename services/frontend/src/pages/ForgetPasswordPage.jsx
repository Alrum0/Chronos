import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LogoIcon from "../assets/Icon/Icon.png";
import { LOGIN_EMAIL_ROUTE } from "../utils/consts";
import { requestPasswordReset } from "../http/authApi";
import { useNotification } from "../contexts/NotificationContext";
import { useSelector } from "react-redux";

export default function ForgetPasswordPage() {
  const emailFromStore = useSelector((state) => state.email.value);
  const [email, setEmail] = useState(emailFromStore || "");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  useEffect(() => {
    if (emailFromStore) {
      setEmail(emailFromStore);
    }
  }, [emailFromStore]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await requestPasswordReset(email);
      setIsSubmitted(true);

      setTimeout(() => {
        navigate(LOGIN_EMAIL_ROUTE);
      }, 5000);
    } catch (error) {
      console.error("Failed to send reset email:", error);
      showNotification(
        error.response?.data?.error ||
          "Failed to send reset email. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigate(LOGIN_EMAIL_ROUTE);
  };

  return (
    <div className="w-full h-screen flex justify-center items-center bg-[#141618]">
      <div className="bg-[#0e0e0e] rounded-4xl px-8 py-8 w-[35%] flex flex-col items-center">
        <img src={LogoIcon} alt="Logo icon" className="w-20 h-20 mb-6" />

        {!isSubmitted ? (
          <>
            <h1 className="text-[#e3e3e3] text-3xl mb-2">Reset Password</h1>
            <p className="text-[#9fa1a0] text-center mb-8 text-sm">
              Enter your email address and we'll send you a link to reset your
              password
            </p>

            <form onSubmit={handleSubmit} className="w-full">
              <div className="flex flex-col gap-1 w-full relative mb-6">
                <input
                  type="email"
                  name="email"
                  id="email"
                  className="peer border border-[#9fa1a0] outline-0 px-2 py-2 w-full transition-all duration-200 focus:border-gray-400 rounded-sm text-white"
                  placeholder=" "
                  value={emailFromStore}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <label
                  htmlFor="email"
                  className="absolute top-2 left-2.5 text-gray-500 transition-all duration-200 bg-[#0e0e0e] px-1 pointer-events-none
                    peer-focus:-translate-y-5 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-5 peer-not-placeholder-shown:scale-85"
                >
                  Email Address
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full text-[#254382] bg-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer hover:bg-[#91b0fa] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
              >
                {isLoading ? "Sending..." : "Send Reset Link"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full text-[#a8c7fa] border border-[#a8c7fa] px-6 py-2 rounded-3xl cursor-pointer hover:bg-[#1a1a1a] transition-colors"
              >
                Back to Login
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="w-16 h-16 bg-[#1e3a5f] rounded-full flex items-center justify-center mx-auto mb-6">
              <svg
                className="w-8 h-8 text-[#a8c7fa]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h2 className="text-[#e3e3e3] text-2xl mb-3">Check Your Email</h2>
            <p className="text-[#9fa1a0] mb-2 text-sm">
              We've sent a password reset link to
            </p>
            <p className="text-[#a8c7fa] mb-6 font-medium">{email}</p>
            <p className="text-[#767877] text-xs mb-8">
              Redirecting to login page...
            </p>
            <button
              onClick={handleBackToLogin}
              className="text-[#a8c7fa] hover:underline cursor-pointer text-sm"
            >
              Return to login now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
