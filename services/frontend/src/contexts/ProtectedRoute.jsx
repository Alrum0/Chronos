import { Navigate } from "react-router-dom";
import { LOGIN_EMAIL_ROUTE } from "../utils/consts";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to={LOGIN_EMAIL_ROUTE} replace />;
  }
  return children;
}
