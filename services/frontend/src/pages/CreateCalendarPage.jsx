import { useState } from "react";
import { useNotification } from "../contexts/NotificationContext";
import { useDispatch, useSelector } from "react-redux";
import { createNewCalendar } from "../store/features/calendarsSlice";

export default function CreateCalendarPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [workspace, setWorkspace] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const { showNotification } = useNotification();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);

  const handleInputChange = (event) => {
    setTitle(event.target.value);
  };

  const handleDescriptionChange = (e) => setDescription(e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await dispatch(
        createNewCalendar({
          title,
          description,
          userId: user.userId,
          workspace,
          isPublic,
        })
      ).unwrap();

      showNotification("Calendar created successfully");
      setTitle("");
      setDescription("");
      setWorkspace(false);
      setIsPublic(false);
    } catch (error) {
      showNotification(
        error?.error || "Calendar creation failed. Please try again."
      );
    }
  };

  return (
    <section className="ml-40 mt-10">
      <h2 className="text-[#a7a9a8] font-extralight">Create a calendar</h2>
      <form onSubmit={handleSubmit} className="w-90 mt-5">
        <div className="flex flex-col gap-1 mt-4 relative">
          <input
            type="text"
            name="title"
            id="title"
            className="peer outline-0 px-4 pt-6 pb-2 w-full transition-all duration-100 rounded-sm text-[#a1a2a3] bg-[#282a2c] focus:border-b-3 focus:border-[#a8c7fa] hover:bg-[#3a3c3e] font-extralight"
            placeholder=" "
            value={title}
            onChange={handleInputChange}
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
              value={description}
              onChange={handleDescriptionChange}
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

        <div className="mt-6">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={workspace}
              onChange={(e) => setWorkspace(e.target.checked)}
              className="w-5 h-5 accent-[#a8c7fa] cursor-pointer"
            />
            <div className="flex flex-col">
              <span className="text-[#a1a2a3] font-extralight group-hover:text-[#c0c1c2]">
                Workspace calendar
              </span>
              <span className="text-[#767877] text-xs font-extralight">
                Invited members will get their own linked calendar
              </span>
            </div>
          </label>
        </div>

        <div className="mt-4">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-5 h-5 accent-[#a8c7fa] cursor-pointer"
            />
            <div className="flex flex-col">
              <span className="text-[#a1a2a3] font-extralight group-hover:text-[#c0c1c2]">
                Public calendar
              </span>
              <span className="text-[#767877] text-xs font-extralight">
                Anyone can view events in this calendar when searching for you
              </span>
            </div>
          </label>
        </div>

        <div className=" ml-3 mt-5 flex flex-col">
          <span className="text-[#767877] font-extralight text-[13px]">
            Owner
          </span>
          <span className="text-[#989898] font-extralight">
            {user.fullName}
          </span>
        </div>

        <button
          type="submit"
          className="mt-5 px-4 py-2 bg-[#a8c7fa] text-[#365694] font-medium rounded-full hover:bg-[#91b0fa] transition-colors duration-200"
        >
          Create a calendar
        </button>
      </form>
    </section>
  );
}
