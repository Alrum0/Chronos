import { Routes, Route, Navigate } from "react-router-dom";
import { routes } from "../route";

export default function AppRouter() {
  return (
    <Routes>
      {routes.map(({ path, component: Component }) => (
        <Route key={path} path={path} element={<Component />} />
      ))}

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
