import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import LayoutWithHeader from "./components/LayoutWithHeader";
import { useAuth } from "./hooks/useAuth";
import {
  REGISTER_ROUTE,
  LOGIN_EMAIL_ROUTE,
  LOGIN_PASSWORD_ROUTE,
  CALENDAR_ROUTE,
  REGISTER_EMAIL_ROUTE,
  CONFIRM_EMAIL_ROUTE,
  REGISTER_INFORMATION_ROUTE,
  REGISTER_PASSWORD_ROUTE,
  FORGET_ROUTE,
  RESET_PASSWORD_ROUTE,
  EDIT_EVENT_ROUTE,
  INVITE_EVENT_ROUTE,
} from "./utils/consts";

import LoginEmailPage from "./pages/LoginEmailPage";
import LoginPasswordPage from "./pages/LoginPasswordPage";
import ConfirmEmailPage from "./pages/ConfirmEmailPages";
import RegisterEmailPage from "./pages/registerPages/RegisterEmailPage";
import RegisterInformationPage from "./pages/registerPages/RegisterInformationPage";
import RegisterPasswordPage from "./pages/registerPages/RegisterPasswordPage";
import ForgetPasswordPage from "./pages/ForgetPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import EditEventPage from "./pages/EditEventPage";

export default function App() {
  useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path={LOGIN_EMAIL_ROUTE} element={<LoginEmailPage />} />
        <Route path={LOGIN_PASSWORD_ROUTE} element={<LoginPasswordPage />} />
        <Route path={CONFIRM_EMAIL_ROUTE} element={<ConfirmEmailPage />} />
        <Route path={REGISTER_EMAIL_ROUTE} element={<RegisterEmailPage />} />
        <Route path={FORGET_ROUTE} element={<ForgetPasswordPage />} />
        <Route path={RESET_PASSWORD_ROUTE} element={<ResetPasswordPage />} />
        <Route
          path={REGISTER_INFORMATION_ROUTE}
          element={<RegisterInformationPage />}
        />
        <Route
          path={REGISTER_PASSWORD_ROUTE}
          element={<RegisterPasswordPage />}
        />
        <Route path={EDIT_EVENT_ROUTE} element={<EditEventPage />} />

        <Route path="/" element={<Navigate to={CALENDAR_ROUTE} replace />} />
        <Route path="/*" element={<LayoutWithHeader />} />
      </Routes>
    </BrowserRouter>
  );
}
