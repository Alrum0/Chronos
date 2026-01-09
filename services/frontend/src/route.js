import CalendarView from "./pages/CalendarView";
import TasksPage from "./pages/TasksPage";
import LoginEmailPage from "./pages/LoginEmailPage";
import LoginPasswordPage from "./pages/LoginPasswordPage";
import CreateCalendarPage from "./pages/CreateCalendarPage";
import SettingsPage from "./pages/SettingsPage";
import AddCalendarPage from "./pages/AddCalendarPage";
import ExportSettingsPage from "./pages/ExportSettingsPage";
import SettingsCalendarPage from "./pages/SettingsCalendarPage";
import AcceptEventInvite from "./pages/AcceptEventInvite";
import AcceptCalendarInvite from "./pages/AcceptCalendarInvite";
import {
  CALENDAR_ROUTE,
  TASKS_ROUTE,
  LOGIN_EMAIL_ROUTE,
  LOGIN_PASSWORD_ROUTE,
  CREATE_CALENDAR_ROUTE,
  SETTINGS_ROUTE,
  ADD_CALENDAR_ROUTE,
  EXPORT_ROUTE,
  CALENDAR_SETTINGS_ROUTE,
  INVITE_EVENT_ROUTE,
  INVITE_CALENDAR_ROUTE,
} from "./utils/consts";

export const routes = [
  {
    path: INVITE_CALENDAR_ROUTE,
    component: AcceptCalendarInvite,
  },
  {
    path: CALENDAR_ROUTE,
    component: CalendarView,
  },
  {
    path: TASKS_ROUTE,
    component: TasksPage,
  },
  {
    path: INVITE_EVENT_ROUTE,
    component: CalendarView,
  },
  {
    path: LOGIN_EMAIL_ROUTE,
    component: LoginEmailPage,
  },
  {
    path: LOGIN_PASSWORD_ROUTE,
    component: LoginPasswordPage,
  },
  {
    path: CREATE_CALENDAR_ROUTE,
    component: CreateCalendarPage,
  },
  {
    path: SETTINGS_ROUTE,
    component: SettingsPage,
  },
  {
    path: ADD_CALENDAR_ROUTE,
    component: AddCalendarPage,
  },
  {
    path: EXPORT_ROUTE,
    component: ExportSettingsPage,
  },
  {
    path: CALENDAR_SETTINGS_ROUTE + "/:id",
    component: SettingsCalendarPage,
  },
];
