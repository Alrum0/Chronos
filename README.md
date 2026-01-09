# Chronos — Collaborative Calendar Application

Chronos is a collaborative calendar application that lets users:

- Create and manage personal calendars
- Add, edit, and delete events with reminders
- Share calendars with other users with different access levels (organizer, editor, attendee, viewer)
- Receive email invitations and real-time notifications
- See holidays from country-specific holiday calendars
- Integrate with Google Calendar
- Switch between **Day / Week / Month** views
- Manage tasks alongside calendar events
- Use a responsive UI (desktop + mobile)

This repository is a monorepo with **backend (Node.js + Express + MongoDB)** and **frontend (React + Vite + Redux + Tailwind CSS)**.  
Everything can be started together via **Docker Compose** or manually.

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Tech Stack](#tech-stack)
3. [Features Overview](#features-overview)
4. [Configuration & Environment Variables](#configuration--environment-variables)
5. [Running with Docker (recommended)](#running-with-docker-recommended)
6. [Running Manually](#running-manually)
7. [API Overview](#api-overview)
8. [Development Notes](#development-notes)
9. [Troubleshooting](#troubleshooting)
10. [Summary](#summary)

---

## Project Structure

```
chronos/
├─ services/
│  ├─ backend/                  # Node.js + Express API
│  │  ├─ config/                # App and DB configuration
│  │  ├─ controllers/           # Route handlers (user, calendar, event)
│  │  ├─ infrastructure/        # Services (email, calendar, event, Google, holidays)
│  │  ├─ middleware/            # Auth, error handling, file uploads
│  │  ├─ models/                # Mongoose models (User, Calendar, Event, etc.)
│  │  ├─ notifications/         # WebSocket setup, scheduler, notification service
│  │  ├─ routes/                # Express routers (user, calendar, event, tasks)
│  │  ├─ static/                # Static files (profile pictures)
│  │  ├─ Dockerfile
│  │  ├─ package.json
│  │  └─ index.js               # Entry point
│  │
│  ├─ frontend/                 # React + Vite SPA
│  │  ├─ public/                # Static assets
│  │  ├─ src/
│  │  │  ├─ assets/             # CSS and icons
│  │  │  ├─ components/         # React components (Calendar, Header, modals, etc.)
│  │  │  ├─ contexts/           # React contexts (Menu, Notification, WebSocket)
│  │  │  ├─ hooks/              # Custom hooks (useAuth, reduxHooks)
│  │  │  ├─ http/               # Axios API clients
│  │  │  ├─ pages/              # Page components (CalendarView, Settings, Login, etc.)
│  │  │  ├─ store/              # Redux store and feature slices
│  │  │  ├─ utils/              # Constants and utilities
│  │  │  ├─ App.jsx             # Main app with routes
│  │  │  └─ main.jsx            # ReactDOM entry point
│  │  ├─ Dockerfile
│  │  ├─ package.json
│  │  └─ vite.config.js
│  │
│  └─ shared/                   # Shared code between backend and frontend
│     ├─ dto/                   # Data Transfer Objects (Zod schemas)
│     │  ├─ calendar/
│     │  ├─ event/
│     │  └─ user/
│     └─ package.json
│
├─ shared/
│  └─ utils/                    # Shared utilities
│
├─ docker-compose.yaml          # MongoDB + backend + frontend
├─ package.json                 # Workspace root
└─ README.md                    # This file
```

---

## Tech Stack

### Backend

- **Node.js 20** + **Express 5**
- **MongoDB** with **Mongoose** ODM
- **JWT-based authentication** (`jsonwebtoken`) with token refresh
- **Password hashing** (`bcryptjs`)
- **Nodemailer** for email notifications (SMTP / Gmail)
- **Agenda** for job scheduling (event reminders)
- **Socket.IO** for real-time WebSocket notifications
- **Zod** for request validation
- **Multer** for file uploads (profile pictures)
- **Google Calendar API** integration

### Frontend

- **React 19** (SPA)
- **Vite 7** as dev server / bundler
- **React Router 7** for routing
- **Redux Toolkit** + **React Redux** for state management
- **Axios** for HTTP requests
- **Tailwind CSS 4** for styling
- **Framer Motion** for animations
- **Socket.IO Client** for real-time notifications
- **React DatePicker** for date selection

### Infrastructure

- **Docker** & **Docker Compose**
- **MongoDB** official image

---

## Features Overview

### Authentication & Profile

- Register with **email + password + login + full name + country + timezone**
- Email confirmation required for account activation
- Login via JWT with automatic token refresh
- Password reset via email
- Google OAuth integration for login
- Protected routes using `ProtectedRoute` component + Redux
- Profile management:
  - Change name, login, email
  - Upload profile picture
  - Set timezone and country

### Calendars

- Each user gets a **default calendar** automatically created after registration
- Create multiple custom calendars with:
  - Title
  - Color
  - Description
  - Workspace mode (for team calendars)
- Sharing calendars:
  - Generate invite links
  - User roles: `organizer`, `editor`, `attendee`, `viewer`
  - Accept/decline calendar invitations
- **Holiday calendars** - auto-subscribe to country-specific holidays (50+ countries supported)
- **Google Calendar integration** - sync and display Google calendars

### Events

- Create, edit, and delete events in calendars
- Event fields:
  - Title, description
  - Start/end date and time
  - Full day option
  - Event type: meeting, task, reminder, event
  - Recurring patterns: daily, weekly, monthly, yearly
  - Custom reminders (minutes before event)
  - Meeting link
  - Color customization
- Event participants with email invitations
- Attendance tracking (going, maybe, not going)
- Events displayed in **Day / Week / Month** views

### Tasks

- Create and manage tasks
- Mark tasks as completed
- View tasks in dedicated Tasks page

### Notifications & Reminders

- **Real-time WebSocket notifications** for:
  - Event creation
  - Event updates
  - Event deletions
  - User leaving/joining events
- **Email notifications** for:
  - Event creation
  - Event invitations
  - Account confirmation
  - Password reset
- **Scheduled reminders** via Agenda job scheduler:
  - Customizable reminder times
  - Support for recurring events

---

## Configuration & Environment Variables

### Backend Environment Variables

Backend environment variables are set via Docker Compose or `.env` file:

| Variable               | Description                       | Example                                                      |
| ---------------------- | --------------------------------- | ------------------------------------------------------------ |
| `PORT`                 | Server port                       | `3000`                                                       |
| `DEBUG_PORT`           | Node.js debug port                | `9229`                                                       |
| `MONGO_URL`            | MongoDB connection string         | `mongodb://admin:password@db:27017/chronos?authSource=admin` |
| `JWT_SECRET`           | Secret for JWT tokens             | `your_jwt_secret_key`                                        |
| `JWT_RENEW_SECRET`     | Secret for refresh tokens         | `renew_secret_key`                                           |
| `EMAIL_HOST`           | SMTP host                         | `smtp.gmail.com`                                             |
| `EMAIL_PORT`           | SMTP port                         | `587`                                                        |
| `EMAIL_USER`           | SMTP username/email               | `your_email@gmail.com`                                       |
| `EMAIL_PASS`           | SMTP password/app password        | `your_app_password`                                          |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID            | `xxxxx.apps.googleusercontent.com`                           |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret        | `GOCSPX-xxxxx`                                               |
| `GOOGLE_REDIRECT_URI`  | Google OAuth redirect URI         | `http://localhost:5173/login/email`                          |
| `ENCRYPTION_KEY`       | Key for encrypting sensitive data | `64-char-hex-string`                                         |
| `ORIGIN`               | Frontend URL for CORS             | `http://localhost:5173`                                      |
| `STATIC_FOLDER_PATH`   | Path to static files              | `/app/services/backend/static`                               |

### Frontend Environment Variables

Frontend uses Vite env variables (`import.meta.env`):

| Variable                   | Description               | Example                             |
| -------------------------- | ------------------------- | ----------------------------------- |
| `VITE_API_URL`             | Backend API URL           | `http://localhost:3000`             |
| `VITE_GOOGLE_CLIENT_ID`    | Google OAuth client ID    | `xxxxx.apps.googleusercontent.com`  |
| `VITE_GOOGLE_REDIRECT_URI` | Google OAuth redirect URI | `http://localhost:5173/login/email` |

---

## Running with Docker (recommended)

This is the simplest way to run **MongoDB + backend + frontend** in one command.

### Requirements

- Docker
- Docker Compose (or `docker compose` CLI)

### Start Services

From the root of the repo:

```bash
docker compose up --build
```

What happens:

- **MongoDB** service starts:
  - Image: `mongo:latest`
  - Port: `27017`
  - Credentials: `admin` / `password`
- **Backend** service builds and runs on port `3000`
  - Debug port available on `9229`
- **Frontend** service builds and runs Vite dev server on port `5173`

### Access the App

- **Frontend (UI)**: http://localhost:5173
- **Backend API**: http://localhost:3000

### Stop Services

```bash
docker compose down
```

Or to stop without removing:

```bash
docker compose stop
```

And restart:

```bash
docker compose start
```

---

## Running Manually

### Prerequisites

- Node.js 20+
- MongoDB running locally or remotely
- npm or yarn

### Install Dependencies

From the root:

```bash
npm install
```

Or install each service separately:

```bash
cd services/backend && npm install
cd services/frontend && npm install
cd services/shared && npm install
```

### Configure Environment

Create `.env` files in `services/backend/` and `services/frontend/` based on the environment variables listed above.

### Start Backend

```bash
cd services/backend
npm run dev
```

### Start Frontend

```bash
cd services/frontend
npm run dev
```

---

## API Overview

All API routes are prefixed with `/api`.

### User Routes (`/api/user`)

| Method | Endpoint                  | Description                         |
| ------ | ------------------------- | ----------------------------------- |
| `POST` | `/register`               | Register new user                   |
| `POST` | `/login`                  | Login user                          |
| `GET`  | `/confirm`                | Confirm email                       |
| `POST` | `/reset-password`         | Request password reset              |
| `POST` | `/reset-password/confirm` | Confirm password reset              |
| `POST` | `/renew-token`            | Refresh JWT token                   |
| `POST` | `/me`                     | Get current user (authenticated)    |
| `PUT`  | `/me`                     | Update current user (authenticated) |
| `GET`  | `/:id`                    | Get user by ID                      |
| `GET`  | `/search`                 | Search users                        |
| `GET`  | `/search/participants`    | Search event participants           |
| `POST` | `/google-sync`            | Set Google sync                     |
| `GET`  | `/google-sync`            | Get Google sync status              |
| `GET`  | `/oauth/google`           | Google OAuth login                  |

### Calendar Routes (`/api/calendar`)

| Method   | Endpoint              | Description                       |
| -------- | --------------------- | --------------------------------- |
| `POST`   | `/`                   | Create calendar                   |
| `GET`    | `/`                   | Get all user calendars            |
| `GET`    | `/integrated`         | Get integrated calendars (Google) |
| `GET`    | `/holidays`           | Get holiday calendars             |
| `POST`   | `/holidays/subscribe` | Subscribe to holiday calendar     |
| `GET`    | `/invite/:id`         | Get calendar by invite link       |
| `POST`   | `/invite/accept/:id`  | Accept calendar invitation        |
| `GET`    | `/:id`                | Get calendar by ID                |
| `PUT`    | `/:id`                | Update calendar                   |
| `DELETE` | `/:id`                | Delete calendar                   |
| `POST`   | `/:id/leave`          | Leave calendar                    |
| `DELETE` | `/:id/user/:userId`   | Remove user from calendar         |

### Event Routes (`/api/event`)

| Method   | Endpoint             | Description                       |
| -------- | -------------------- | --------------------------------- |
| `POST`   | `/`                  | Create event                      |
| `GET`    | `/`                  | List events                       |
| `GET`    | `/user/:userId`      | Get user's visible events         |
| `GET`    | `/:id`               | Get event by ID                   |
| `GET`    | `/invite/:id`        | Get event by invite link (public) |
| `POST`   | `/invite/accept/:id` | Accept event invitation           |
| `PUT`    | `/:id`               | Update event                      |
| `DELETE` | `/:id`               | Delete event                      |
| `POST`   | `/:id/attendance`    | Set attendance status             |
| `POST`   | `/:id/leave`         | Leave event                       |

### Tasks Routes (`/api/tasks`)

| Method   | Endpoint | Description    |
| -------- | -------- | -------------- |
| `POST`   | `/`      | Create task    |
| `GET`    | `/`      | List tasks     |
| `GET`    | `/:id`   | Get task by ID |
| `PUT`    | `/:id`   | Update task    |
| `DELETE` | `/:id`   | Delete task    |

---

## Development Notes

### Auth Flow on Frontend

1. On successful login, JWT token is stored in `localStorage` under key `token`
2. Axios instance attaches `Authorization: Bearer <token>` header
3. If backend responds with `401`, interceptor:
   - Attempts to refresh token via `/renew-token`
   - On success, retries original request
   - On failure, clears token and redirects to `/login/email`

### WebSocket Notifications

- Socket.IO connection established after login
- Token passed via `auth.token`
- Events emitted to specific users via `emitToUser(userId, event, data)`
- Frontend subscribes via `WebSocketContext`

### Job Scheduling

- **Agenda** handles scheduled reminders
- Jobs stored in MongoDB `agendaJobs` collection
- Reminders scheduled when events are created/updated
- Supports recurring event reminders

### Static Files

- Backend serves `/api/static` folder
- Profile pictures stored in `static/profile_pictures/`
- Default profile picture: `/api/static/defaultPicture.png`

### Holiday Calendars

- Uses [Nager.Date API](https://date.nager.at/) for public holidays
- System calendars created per country
- Users auto-subscribed based on country preference
- 50+ countries supported

---

## Troubleshooting

### MongoDB Connection Errors

```
MongooseServerSelectionError: connect ECONNREFUSED
```

**Solutions:**

- Ensure MongoDB is running (`docker ps` for Docker)
- Check `MONGO_URL` is correct (host, port, credentials, `authSource`)
- For Docker, use service name `db` instead of `localhost`

### CORS Errors

If you see CORS policy errors in browser DevTools:

- Ensure `ORIGIN` in backend matches frontend URL
- Restart backend after changing environment variables

### Emails Not Sending

- Check SMTP configuration (host, port, user, password)
- For Gmail, use an **App Password** (not regular password)
- Check backend logs for email-related errors
- Ensure `EMAIL_PORT` is correct (587 for TLS, 465 for SSL)

### JWT Issues / Frequent Logouts

- Ensure `JWT_SECRET` and `JWT_RENEW_SECRET` are set and not changed
- Token expires in 1 hour, refresh token in 7 days
- Changing secrets invalidates all existing tokens

### WebSocket Connection Failed

- Ensure backend is running and accessible
- Check if token is valid
- Verify Socket.IO CORS settings match frontend origin

---

## Summary

Chronos is a full-featured collaborative calendar application with:

- ✅ User authentication with email confirmation and Google OAuth
- ✅ Multiple calendars with sharing and role-based access
- ✅ Rich event management with recurring events and reminders
- ✅ Real-time notifications via WebSockets
- ✅ Email notifications for invites and reminders
- ✅ Google Calendar integration
- ✅ Country-specific holiday calendars
- ✅ Task management
- ✅ Responsive React frontend with Day/Week/Month views
- ✅ Docker Compose for easy deployment

Start building your collaborative calendar experience today! 🚀
