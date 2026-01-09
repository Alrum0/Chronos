import LogoProfile from "../assets/Icon/User-logo.jpg";
import PlusIcon from "../assets/Icon/plus-icon.svg?react";
import TrashIcon from "../assets/Icon/trash-icon.svg?react";
import LinksIcon from "../assets/Icon/links-icon.svg?react";

import AddPeopleModal from "../components/modals/AddPeopleModal";

import { getUserById } from "../http/userApi";
import { SETTINGS_ROUTE } from "../utils/consts";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getCalendarById,
  removeUserFromCalendar,
  removeWorkspaceMember,
  leaveCalendar,
} from "../http/calendarApi";
import { useNotification } from "../contexts/NotificationContext";
import { useDispatch, useSelector } from "react-redux";
import {
  removeCalendarAsync,
  updateCalendarAsync,
} from "../store/features/calendarsSlice";

export default function SettingsCalendarPage() {
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [calendarData, setCalendarData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    isPublic: false,
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { showNotification } = useNotification();
  const { id } = useParams();

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector((state) => state.user);

  const isOwner =
    calendarData?.authorId &&
    currentUser.userId &&
    String(calendarData.authorId) === String(currentUser.userId);

  useEffect(() => {
    if (!id) return;

    const getCalendar = async () => {
      try {
        const { data } = await getCalendarById(id);
        setCalendarData(data);
      } catch (error) {
        console.error("Error fetching calendar data:", error);
      }
    };
    getCalendar();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    if (calendarData) {
      setForm({
        title: calendarData.title || "",
        description: calendarData.description || "",
        isPublic: calendarData.public === "public",
      });
      setHasChanges(false);
    }
  }, [calendarData]);

  const handleClickDelete = async () => {
    if (!id) return;

    try {
      await dispatch(removeCalendarAsync(id)).unwrap();
      showNotification("Calendar deleted successfully");
      navigate(SETTINGS_ROUTE);
    } catch (error) {
      showNotification(
        error?.error || "Failed to delete calendar. Please try again."
      );
    }
  };

  const handleLeaveCalendar = async () => {
    if (!id) return;

    try {
      await leaveCalendar(id);
      showNotification("Left calendar successfully");
      navigate(SETTINGS_ROUTE);
    } catch (error) {
      showNotification(
        error?.error || "Failed to leave calendar. Please try again."
      );
    }
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!id || !calendarData) return;

    try {
      const updates = {};

      if (form.title !== calendarData.title) {
        updates.title = form.title;
      }
      if (form.description !== calendarData.description) {
        updates.description = form.description;
      }
      if ((form.isPublic ? "public" : "private") !== calendarData.public) {
        updates.public = form.isPublic ? "public" : "private";
      }

      if (Object.keys(updates).length === 0) {
        showNotification("No changes to save");
        return;
      }

      await dispatch(updateCalendarAsync({ calendarId: id, updates })).unwrap();

      setCalendarData({
        ...calendarData,
        ...updates,
      });
      setHasChanges(false);
      showNotification("Saved changes successfully");
    } catch (error) {
      showNotification("Failed to save changes");
    }
  };

  useEffect(() => {
    if (!calendarData?.authorId) return;

    const fetchUser = async () => {
      try {
        const { data } = await getUserById(calendarData?.authorId);
        setUserData(data);
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };
    fetchUser();
  }, [calendarData?.authorId]);

  const handleRemoveUser = async (userId) => {
    if (!id) return;
    if (String(calendarData?.authorId) !== String(currentUser.userId)) return;

    try {
      await removeUserFromCalendar(id, userId);
      setCalendarData({
        ...calendarData,
        users: calendarData.users.filter((user) => user._id !== userId),
      });
      showNotification("User removed successfully");
    } catch (error) {
      showNotification("Failed to remove user");
    }
  };

  const handleRemoveWorkspaceMember = async (userId) => {
    if (!id) return;
    if (String(calendarData?.authorId) !== String(currentUser.userId)) return;

    try {
      await removeWorkspaceMember(id, userId);
      setCalendarData({
        ...calendarData,
        workspaceMembers: calendarData.workspaceMembers?.filter(
          (user) => user._id !== userId
        ),
      });
      showNotification("Workspace member removed successfully");
    } catch (error) {
      showNotification("Failed to remove workspace member");
    }
  };

  return (
    <>
      <section className="ml-40 mt-10 overflow-y-auto h-[calc(100vh-8rem)] pr-6">
        <div className="w-110">
          <div className="flex items-center gap-3">
            <h2 className="text-[#a7a9a8] font-extralight">
              Calendar settings
            </h2>
            {calendarData?.workspace && (
              <span className="px-2 py-0.5 bg-[#3a3c3e] text-[#a8c7fa] text-xs rounded-full font-medium">
                Workspace
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1 mt-4 relative">
            <input
              type="text"
              name="title"
              id="title"
              className="peer outline-0 px-4 pt-6 pb-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight"
              value={form.title}
              onChange={(e) => handleChange("title", e.target.value)}
            />
            <label
              htmlFor="title"
              className="absolute top-4 left-2.5 text-[#9d9f9f] transition-color duration-100 bg-[#282a2c] peer-focus:text-[#a8c7fa] px-1 pointer-events-none font-extralight
                    peer-focus:-translate-y-4 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-4 peer-not-placeholder-shown:scale-85
                    peer-hover:bg-[#3a3c3e]"
            >
              Title
            </label>
          </div>

          <div className="mt-4">
            <div className="flex flex-col gap-1 mt-4 relative">
              <textarea
                type="text"
                name="description"
                id="description"
                className="peer outline-0 px-4 pt-6 pb-2 w-full transition-color duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] resize-none min-h-24 hover:bg-[#3a3c3e] font-extralight"
                placeholder=" "
                value={form.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
              <label
                htmlFor="description"
                className="absolute top-4 left-1 text-[#9d9f9f] transition-color duration-100 peer-focus:text-[#a8c7fa] bg-[#282a2c] px-1 pointer-events-none font-extralight
                    peer-focus:-translate-y-4 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-4 peer-not-placeholder-shown:scale-85
                    peer-hover:bg-[#3a3c3e]"
              >
                Description
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-1 mt-4 relative">
            <input
              type="text"
              name="owner"
              id="owner"
              className="peer outline-0 px-4 pt-6 pb-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight"
              placeholder=" "
              value={userData?.login}
              readOnly
            />
            <label
              htmlFor="owner"
              className="absolute top-4 left-2.5 text-[#767877] font-extralight transition-color duration-100 bg-[#282a2c] peer-focus:text-[#a8c7fa] px-1 pointer-events-none 
                    peer-focus:-translate-y-4 peer-focus:scale-85
                    peer-not-placeholder-shown:-translate-y-4 peer-not-placeholder-shown:scale-85
                    peer-hover:bg-[#3a3c3e]"
            >
              Owner
            </label>
          </div>

          <button className="mt-5 px-4 py-2 border border-[#6f7170] text-[#a8c7fa] rounded-full hover:bg-[#1e2126] transition-colors duration-200 font-[350]">
            Export calendar
          </button>

          {/* Public/Private toggle - only for owner */}
          {isOwner && (
            <div className="mt-6">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={form.isPublic}
                  onChange={(e) => handleChange("isPublic", e.target.checked)}
                  className="w-5 h-5 accent-[#a8c7fa] cursor-pointer"
                />
                <div className="flex flex-col">
                  <span className="text-[#a1a2a3] font-extralight group-hover:text-[#c0c1c2]">
                    Public calendar
                  </span>
                  <span className="text-[#767877] text-xs font-extralight">
                    Anyone can view events when searching for you
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Save button */}
          {isOwner && (
            <button
              onClick={handleSave}
              disabled={!hasChanges}
              className={`mt-6 px-6 py-2 rounded-full font-medium transition-colors duration-200 ${
                hasChanges
                  ? "bg-[#a8c7fa] text-[#365694] hover:bg-[#91b0fa]"
                  : "bg-[#3a3c3e] text-[#6f7170] cursor-not-allowed"
              }`}
            >
              Save changes
            </button>
          )}
        </div>
        <section className="w-150">
          <div className="mt-10">
            <h2 className="text-[#8f8f8f] font-extralight">Have access to:</h2>
            <hr className="w-full mt-2 text-[#383a39] h-2" />
            {calendarData?.users?.length === 0 && (
              <p className="text-[13px] text-[#767877] mt-2">
                No users or groups have been added yet.
              </p>
            )}
            {calendarData?.users?.length > 0 &&
              calendarData.users.map((user) => (
                <div
                  key={user._id}
                  className=" mt-4 flex gap-4 items-center justify-between"
                >
                  <div className="flex gap-4 items-center">
                    <img
                      src={user.photoUrl || LogoProfile}
                      alt="Logo profile"
                      className="w-7 h-7 rounded-full"
                    />
                    <div className="flex flex-col">
                      <span className="text-sm text-[#a1a3a2]">
                        {user.fullName}
                      </span>
                      <span className="text-[13px] text-[#767877]">
                        {user.email}
                      </span>
                    </div>
                  </div>
                  {String(calendarData?.authorId) ===
                    String(currentUser.userId) && (
                    <button
                      onClick={() => handleRemoveUser(user._id)}
                      className="p-2 hover:bg-[#3a3c3e] rounded transition-colors"
                    >
                      <TrashIcon className="w-4 h-4 text-[#a8c7fa]" />
                    </button>
                  )}
                </div>
              ))}
            {/* <div className=" mt-1 flex gap-4 items-center">
              <img
                src={userData?.photoUrl}
                alt="Logo profile"
                className="w-7 h-7 rounded-full"
              />
              <div className="flex flex-col">
                <span className="text-sm text-[#a1a3a2]">
                  {userData?.login} (Owner)
                </span>
                <span className="text-[13px] text-[#767877]">
                  {userData?.email}
                </span>
              </div>
            </div> */}
            <hr className="w-full mt-2 text-[#383a39] h-2" />
          </div>
          {calendarData?.workspace && (
            <div className="mt-10">
              <h2 className="text-[#8f8f8f] font-extralight">
                Workspace members:
                <span className="ml-2 text-xs text-[#a8c7fa]">
                  (via linked calendars)
                </span>
              </h2>
              <hr className="w-full mt-2 text-[#383a39] h-2" />
              {(!calendarData?.workspaceMembers ||
                calendarData.workspaceMembers.length === 0) && (
                <p className="text-[13px] text-[#767877] mt-2">
                  No workspace members have joined yet.
                </p>
              )}
              {calendarData?.workspaceMembers?.length > 0 &&
                calendarData.workspaceMembers.map((user) => (
                  <div
                    key={user._id}
                    className=" mt-4 flex gap-4 items-center justify-between"
                  >
                    <div className="flex gap-4 items-center">
                      <img
                        src={user.photoUrl || LogoProfile}
                        alt="Logo profile"
                        className="w-7 h-7 rounded-full"
                      />
                      <div className="flex flex-col">
                        <span className="text-sm text-[#a1a3a2]">
                          {user.fullName}
                        </span>
                        <span className="text-[13px] text-[#767877]">
                          {user.email}
                        </span>
                      </div>
                    </div>
                    {isOwner && (
                      <button
                        onClick={() => handleRemoveWorkspaceMember(user._id)}
                        className="p-2 hover:bg-[#3a3c3e] rounded transition-colors"
                      >
                        <TrashIcon className="w-4 h-4 text-[#a8c7fa]" />
                      </button>
                    )}
                  </div>
                ))}
              <hr className="w-full mt-2 text-[#383a39] h-2" />
            </div>
          )}
          {isOwner && (
            <div className="mt-10">
              <h2 className="text-[#8f8f8f] font-extralight">Invite link</h2>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 px-4 py-2 bg-[#282a2c] rounded-lg text-[#a1a2a3] text-sm truncate">
                  {calendarData?.inviteLink || "Loading..."}
                </div>
                <button
                  className="px-4 py-2 bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium flex items-center gap-2"
                  onClick={() => {
                    navigator.clipboard.writeText(calendarData?.inviteLink);
                    showNotification("Invite link copied to clipboard");
                  }}
                >
                  <LinksIcon className="w-4 h-4" />
                  Copy
                </button>
              </div>
            </div>
          )}
          <div className="mt-10">
            <h2 className="text-[#8f8f8f] font-extralight">
              {isOwner ? "Deleting the calendar" : "Leave the calendar"}
            </h2>
            {isOwner ? (
              <>
                <p className="text-[13px] text-[#8f8f8f] mt-2">
                  All events in this calendar will be deleted. As a result of
                  the calendars of invited guests, these events will also
                  disappear. Learn more{" "}
                  <span className="underline cursor-pointer text-[#a8c7fa] font-extralight">
                    about deleting calendars...
                  </span>
                </p>
                <button
                  className={`mt-4 px-4 py-2 border rounded-full font-[350] transition-colors duration-200 ${
                    calendarData?.defaultCalendar
                      ? "border-[#666] text-[#888] cursor-not-allowed opacity-50"
                      : "border-[#6f7170] text-[#a8c7fa] hover:bg-[#1e2126]"
                  }`}
                  onClick={handleClickDelete}
                  disabled={calendarData?.defaultCalendar}
                >
                  Delete calendar
                </button>
                {calendarData?.defaultCalendar && (
                  <p className="text-[13px] text-[#888] mt-2">
                    Default calendar cannot be deleted
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-[13px] text-[#8f8f8f] mt-2">
                  You will no longer have access to this calendar
                </p>
                <button
                  className="mt-4 px-4 py-2 border border-[#6f7170] text-[#a8c7fa] rounded-full hover:bg-[#1e2126] transition-colors duration-200 font-[350]"
                  onClick={handleLeaveCalendar}
                >
                  Leave calendar
                </button>
              </>
            )}
          </div>
        </section>
      </section>
      <AddPeopleModal
        calendar={calendarData}
        isOpen={isOpenModal}
        onClose={() => setIsOpenModal(false)}
      />
    </>
  );
}
