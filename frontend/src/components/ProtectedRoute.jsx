import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles }) {
  const userRole = localStorage.getItem("role");

  if (!userRole) {
    // Not logged in, redirect to login
    return <Navigate to="/" replace />;
  }

  return allowedRoles.includes(userRole) ? (
    <Outlet />
  ) : <Navigate to="/" replace />; // Or to an "Unauthorized" page
}