import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Not logged in at all → send to login
  if (!token || !role) {
    return <Navigate to="/" replace />;
  }

  // Logged in but trying to access a forbidden route
  if (!allowedRoles.includes(role)) {
    if (role === "admin") return <Navigate to="/admin/dashboard" replace />;
    if (role === "teacher") return <Navigate to="/dashboard" replace />;
    if (role === "assessor") return <Navigate to="/assessor/dashboard" replace />;
  }

  // All good → continue to the requested page
  return <Outlet />;
}
