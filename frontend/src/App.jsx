import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Suspense, useState } from "react";
import LoadingOverlay from "./components/LoadingOverlay";

// AUTH
import Login from "./views/auth/Login";

// LAYOUTS
import MainLayout from "./views/layouts/MainLayout";
import AdminLayout from "./views/layouts/AdminLayout";

// TEACHER PAGES
import Dashboard from "./views/teacher/Dashboard";
import Achievements from "./views/teacher/Achievements";
import AddAchievement from "./views/teacher/AddAchievement";
import AchievementDetails from "./views/teacher/AchievementDetails";
import IPCRFUpload from "./views/teacher/IPCRFUpload";
import ReadinessChecker from "./views/teacher/ReadinessChecker";
import Profile from "./views/teacher/Profile";

// ADMIN PAGES
import AdminDashboard from "./views/admin/AdminDashboard";
import TeachersList from "./views/admin/TeachersList";
import TeacherDetails from "./views/admin/TeacherDetails";
import Approvals from "./views/admin/Approvals";

function App() {
  const [loading] = useState(false);

  return (
    <Router>

      {/* Global Toast Notifications */}
      <ToastContainer position="top-right" autoClose={2000} theme="light" />

      {/* Global Loading Overlay */}
      <LoadingOverlay loading={loading} />

      <Suspense fallback={<LoadingOverlay loading={true} />}>
        <Routes>

          {/* PUBLIC ROUTE */}
          <Route path="/" element={<Login />} />

          {/* TEACHER ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/add-achievement" element={<AddAchievement />} />
              <Route path="/achievement/:id" element={<AchievementDetails />} />
              <Route path="/ipcrf" element={<IPCRFUpload />} />
              <Route path="/readiness" element={<ReadinessChecker />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Route>

          {/* ADMIN ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="teachers" element={<TeachersList />} />
              <Route path="teacher/:id" element={<TeacherDetails />} />
              <Route path="approvals" element={<Approvals />} />
            </Route>
          </Route>

        </Routes>
      </Suspense>

    </Router>
  );
}

export default App;
