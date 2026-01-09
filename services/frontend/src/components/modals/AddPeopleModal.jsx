import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { createPortal } from "react-dom";

export default function AddPeopleModal({ calendar, isOpen, onClose }) {
  const [isEmty, setIsEmpty] = useState(true);

  if (!isOpen) return null;
  const copyInviteLink = () => {
    navigator.clipboard.writeText(calendar.inviteLink);
  };
  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <div
          className="bg-(--color-background-modal) rounded-3xl p-4 sm:p-6 max-w-md w-full mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="text-2xl text-(--color-text-primary) font-extralight">
            Access for users
          </h2>
          <hr className="w-full mt-3 border-0 bg-[#383a39] h-0.5 " />
          <div>
            <div className="ml-6 mt-4">
              <div className="flex items-center mt-2 gap-4">
                {calendar.inviteLink ? (
                  <button
                    className="mt-4 px-6 py-2 text-sm bg-[#a8c7fa] text-[#1e1f20] rounded-lg hover:bg-[#93b8f5] transition-colors font-medium "
                    onClick={copyInviteLink}
                  >
                    Copy invite link
                  </button>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex gap-4 justify-end mt-8">
            <button
              className="text-[#869dc4] font-normal hover:bg-[#32373d] px-4 py-2 rounded-full"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              disabled={isEmty}
              className={`font-normal px-4 py-2 rounded-full ${
                isEmty ? "text-[#5f6062]" : "text-[#869dc4] hover:bg-[#32373d]"
              }`}
            >
              Send
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
