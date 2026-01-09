import { createContext, useContext, useState } from "react";

const MenuContext = createContext(undefined);

export function MenuProvider({ children }) {
  const [isOpen, setIsOpen] = useState(true);

  const toggle = () => setIsOpen((prev) => !prev);

  return (
    <MenuContext.Provider value={{ isOpen, setOpen: setIsOpen, toggle }}>
      {children}
    </MenuContext.Provider>
  );
}

export function useMenu() {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error("useMenu must be used within MenuProvider");
  }
  return context;
}
