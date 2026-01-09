import { useEffect, useState, useRef } from "react";
import { useNotification } from "../contexts/NotificationContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LOGIN_EMAIL_ROUTE } from "../utils/consts";
import { confirmEmail } from "../http/authApi";
import { isSuccessResponse } from "../http/index";

export default function ConfirmPages() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const { showNotification } = useNotification();
  const hasConfirmed = useRef(false);

  useEffect(() => {
    const handleConfirm = async () => {
      if (hasConfirmed.current) return;
      hasConfirmed.current = true;

      const token = searchParams.get("token");
      const userId = searchParams.get("userId");

      if (!token || !userId) {
        setStatus("error");
        showNotification("Invalid confirmation link");
        return;
      }

      try {
        const response = await confirmEmail(userId, token);

        if (isSuccessResponse(response)) {
          setStatus("success");
          showNotification("Email confirmed successfully!");
          setTimeout(() => navigate(LOGIN_EMAIL_ROUTE), 2000);
        } else {
          setStatus("error");
          showNotification(response.data?.error || "Error confirming email");
        }
      } catch (error) {
        setStatus("error");
        const errorMessage =
          error.response?.data?.error ||
          "Error confirming email. Please try again.";
        showNotification(errorMessage);
      }
    };

    handleConfirm();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-[#131314] flex items-center justify-center">
      <div className="bg-[#1e1e1f] p-8 rounded-lg shadow-lg max-w-md w-full text-center">
        {status === "loading" && (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white">Confirming your email...</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="text-green-500 text-5xl mb-4">✓</div>
            <h1 className="text-2xl font-bold text-white mb-2">Success!</h1>
          </>
        )}

        {status === "error" && (
          <>
            <div className="text-red-500 text-5xl mb-4">✗</div>
            <h1 className="text-2xl font-bold text-white mb-2">Error</h1>
            <p className="text-gray-300 mb-4">Confirmation failed</p>
            <button
              onClick={() => navigate(LOGIN_EMAIL_ROUTE)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Go to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}
