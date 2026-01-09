import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import ProfileIcon from "../../assets/Icon/User-logo.jpg";
import { updateUser } from "../../http/userApi";

import ExitIcon from "../../assets/Icon/exit-icon.svg?react";

export default function ExitModal({ isOpen, onClose }) {
  const user = useSelector((state) => state.user);
  const modalRef = useRef(null);

  const updatePhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("photo", file);
    try {
      await updateUser(formData);
      window.location.reload();
    } catch (err) {
      console.error("Failed to update photo:", err);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        onClose();
      }
    };

    setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        ref={modalRef}
        className="bg-[#292a2c] px-4 sm:px-6 pt-4 pb-4 rounded-4xl border border-[#444] w-[calc(100vw-2rem)] max-w-sm md:w-80"
        style={{
          position: "absolute",
          top: window.innerWidth >= 768 ? 72 : "50%",
          right: window.innerWidth >= 768 ? 16 : undefined,
          left: window.innerWidth < 768 ? "50%" : undefined,
          transform: window.innerWidth < 768 ? "translate(-50%, -50%)" : "none",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center">
          <h2 className="text-(--color-text-primary)">{user.email}</h2>
          <div className="mt-4">
            <div className="flex items-center">
              <div
                className="cursor-pointer 
                                border-t border-t-red-500
                                border-r border-r-green-500
                                border-b border-b-blue-500
                                border-l border-l-yellow-500 rounded-full p-0.5"
              >
                <label htmlFor="photoInput" className="cursor-pointer">
                  <img
                    src={user.photoUrl || ProfileIcon}
                    alt="Logo pofile"
                    className="w-18 h-18 rounded-full "
                  />
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={updatePhoto}
                  className="hidden"
                  visible={false}
                  id="photoInput"
                />
              </div>
            </div>
          </div>
          <span className="mt-2 text-2xl text-(--color-text-primary) font-light">
            Hello, {user.login}!
          </span>

          <button
            className="flex gap-2 p-4 mt-6 bg-[#1b1b1b] hover:bg-[#37393a] w-full justify-center items-center rounded-full transition-colors"
            onClick={() => {
              localStorage.removeItem("token");
              window.location.reload();
            }}
          >
            <ExitIcon className="w-6 h-6 text-(--color-text-primary)" />
            <span className="text-(--color-text-primary)">Exit</span>
          </button>

          <div className="flex gap-2 mt-4">
            <span className="text-nowrap text-[13px] hover:bg-[#37393a] transition-colors p-1 text-(--color-text-primary)">
              Confidentiality policy
            </span>
            <span className="-mt-1 text-(--color-text-primary)">.</span>
            <span className="text-nowrap text-[13px] hover:bg-[#37393a] transition-colors p-1 text-(--color-text-primary)">
              Conditions of use
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
