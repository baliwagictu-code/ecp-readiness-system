import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";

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
  return (
    <Router>
      <Routes>

        {/* LOGIN */}
        <Route path="/" element={<Login />} />

        {/* TEACHER ROUTES WRAPPED IN MAINLAYOUT */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/achievements" element={<Achievements />} />
          <Route path="/add-achievement" element={<AddAchievement />} />
          <Route path="/achievement/:id" element={<AchievementDetails />} />
          <Route path="/ipcrf" element={<IPCRFUpload />} />
          <Route path="/readiness" element={<ReadinessChecker />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* ADMIN ROUTES WRAPPED IN ADMINLAYOUT */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="teachers" element={<TeachersList />} />
            <Route path="teacher/:id" element={<TeacherDetails />} />
            <Route path="approvals" element={<Approvals />} />
          </Route>
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
