import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useAppDispatch, useAppSelector } from "../../hooks/reduxHooks";
import { closeTaskModal } from "../../store/features/taskModalSlice";

import ClockIcon from "../../assets/Icon/clock-icon.svg?react";
import CheckIcon from "../../assets/Icon/check-icon.svg?react";
import ChevronIcon from "../../assets/Icon/chevron.svg?react";
import MenuIcon2 from "../../assets/Icon/menu-icon-2.svg?react";
import TaskIcon from "../../assets/Icon/tasks-icon.svg?react";
import PlusIcon from "../../assets/Icon/plus-icon.svg?react";

export default function CreateTaskModal({ isOpen }) {
  const dispatch = useAppDispatch();
  const todayDate = useAppSelector((state) => state.today.todayDate);
  const todayTime = useAppSelector((state) => state.today.time);
  const [date, setDate] = useState(todayDate);
  const [time, setTime] = useState(todayTime);
  const [allDay, setAllDay] = useState(false);
  const [selectRepeatOpen, setSelectRepeatOpen] = useState(false);
  const [description, setDescription] = useState("");

  const modalRef = (useRef < HTMLDivElement) | (null > null);
  const root = document.getElementById("modal-root") || document.body;

  useEffect(() => {
    function handleClickOutside(event) {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        dispatch(closeTaskModal());
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-49 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" />

      <div
        ref={modalRef}
        className="relative w-full max-w-xl mx-4 bg-[#1e1f20] rounded-3xl p-4 sm:p-8"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex justify-end -mr-2 -mt-4">
          <button
            onClick={() => dispatch(closeTaskModal())}
            className="hover:bg-[#34373a] rounded-full w-8 h-8 flex items-center justify-center transition-colors"
          >
            <PlusIcon className="w-6 h-6 text-(--color-text-primary) rotate-45" />
          </button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="ml-12">
            <input
              type="text"
              placeholder="Add title"
              className="w-full placeholder:text-(--color-text-primary) outline-none text-white text-2xl border-b border-[#3a3d3c]  bg-transparent"
            />
          </div>
          <div className="mt-6 flex items-center gap-4">
            <ClockIcon className="w-6 h-6 text-(--color-text-primary)" />
            <div className="flex gap-4">
              <input
                type="text"
                value={date}
                placeholder="Choose date"
                className="text-white w-34 h-10 p-4 outline-none bg-[#333537] placeholder:text-[14px] rounded-sm"
                onChange={(e) => setDate(e.target.value)}
              />
              {!allDay && (
                <input
                  type="text"
                  value={time}
                  placeholder="Choose time"
                  className="text-white w-full h-10 p-4 outline-none bg-[#333537] placeholder:text-[14px] rounded-sm"
                  onChange={(e) => setTime(e.target.value)}
                />
              )}
            </div>
          </div>
          <div className="mt-4 ml-12">
            <label className="flex items-center gap-2 cursor-pointer relative group">
              <input
                type="checkbox"
                checked={allDay}
                onChange={() => setAllDay(!allDay)}
                className="hidden peer"
              />

              <div className="relative">
                <span
                  className={`absolute -inset-3 rounded-full bg-[#2e2f30] opacity-0 
                       transition-color duration-400
                       pointer-events-none
                       group-hover:opacity-30  ${
                         allDay ? "bg-[#243153]" : "bg-[#34373a]"
                       }`}
                />
                <div
                  className={`relative w-4.5 h-4.5 rounded-xs transition-colors duration-300 ${
                    allDay
                      ? "bg-[#a8c7fa]"
                      : "bg-transparent border-2 border-white"
                  }`}
                >
                  <CheckIcon
                    className={`${
                      allDay ? "block" : "hidden"
                    }  w-full h-full text-black`}
                  />
                </div>
              </div>
              <span className="text-(--color-text-primary) ml-3">All day</span>
            </label>
          </div>
          <div className="mt-5 pl-9">
            <div className="relative w-[40%]">
              <input
                type="text"
                className="text-white h-10 p-4 pr-8 outline-none bg-[#333537] placeholder:text-[14px] rounded-sm 
                 w-full border-b border-transparent focus:border-b-[3px] focus:border-[#a8c7fa] transition-colors duration-200"
                placeholder="Not repeat"
                onClick={() => setSelectRepeatOpen(!selectRepeatOpen)}
              />
              <ChevronIcon
                className={`w-4 h-4 text-(--color-text-primary) absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  selectRepeatOpen ? "rotate-90 text-[#a8c7fa]" : "-rotate-90"
                }`}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-4">
            <MenuIcon2 className="mt-2 w-6 h-6 text-(--color-text-primary)" />
            <textarea
              name="description"
              id="description"
              placeholder="Add description"
              rows={4}
              className="w-full bg-[#333537] p-2 placeholder:text-[14px] rounded-sm text-white outline-none resize-none"
              onChange={(e) => setDescription(e.target.value)}
            ></textarea>
          </div>
          <div className="mt-5 flex gap-4 items-center">
            <TaskIcon className="w-6 h-6 text-(--color-text-primary)" />
            <div className="relative w-[40%]">
              <input
                type="text"
                className="text-white h-10 p-4 pr-8 outline-none bg-[#333537] placeholder:text-[14px] rounded-sm 
                 w-full border-b border-transparent focus:border-b-[3px] focus:border-[#a8c7fa] transition-colors duration-200"
                placeholder="Not repeat"
                onClick={() => setSelectRepeatOpen(!selectRepeatOpen)}
              />
              <ChevronIcon
                className={`w-4 h-4 text-(--color-text-primary) absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  selectRepeatOpen ? "rotate-90 text-[#a8c7fa]" : "-rotate-90"
                }`}
              />
            </div>
          </div>
          <div className="flex justify-end mt-10">
            <button
              className={` px-6 py-1.5 rounded-3xl  ${
                description.length === 0
                  ? "cursor-not-allowed bg-[#363738] text-[#6b6b6c]"
                  : "cursor-pointer bg-[#a8c7fa] text-[#254382]"
              }`}
              disabled={description.length === 0}
              onClick={() => {}}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>,
    root
  );
}
