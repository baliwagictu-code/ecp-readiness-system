import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Suspense } from "react";
import LoadingOverlay from "./components/LoadingOverlay";

// AUTH
import Login from "./views/auth/Login";

// LAYOUTS
import MainLayout from "./views/layouts/MainLayout";
import AdminLayout from "./views/layouts/AdminLayout";
import AssessorLayout from "./views/layouts/AssessorLayout";

// TEACHER PAGES
import Dashboard from "./views/teacher/Dashboard";
import Achievements from "./views/teacher/Achievements";
import AchievementDetails from "./views/teacher/AchievementDetails";
import ReadinessChecker from "./views/teacher/ReadinessChecker";
import Profile from "./views/teacher/Profile";
import Documents from "./views/teacher/Documents";
import TeacherIER from "./views/teacher/TeacherIER";
import TeacherAnnouncements from "./views/teacher/TeacherAnnouncements";
import Education from "./views/teacher/Education";
import Eligibility from "./views/teacher/Eligibility";
import Training from "./views/teacher/Training";
import Performance from "./views/teacher/Performance";
import Experience from "./views/teacher/Experience";

// ADMIN PAGES
import AdminDashboard from "./views/admin/AdminDashboard";
import TeachersList from "./views/admin/TeachersList";
import TeacherDetails from "./views/admin/TeacherDetails";
import Approvals from "./views/admin/Approvals";
import AdminDocuments from "./views/admin/AdminDocuments";
import AdminIER from "./views/admin/AdminIER";
import AdminAnnouncements from "./views/admin/AdminAnnouncements";
import AdminApplications from "./views/admin/AdminApplications";

// ASSESSOR PAGES
import AssessorDashboard from "./views/assessor/AssessorDashboard";
import AssessorReports from "./views/assessor/AssessorReports"; // NEW
import AssignedTeachers from "./views/assessor/AssignedTeachers";
function App() {
  return (
    <Router>
      <ToastContainer position="top-right" autoClose={2000} theme="light" />
      <LoadingOverlay />

      <Suspense fallback={<LoadingOverlay loading={true} />}>
        <Routes>

          {/* LOGIN */}
          <Route path="/" element={<Login />} />

          {/* TEACHER ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/achievements/:id" element={<AchievementDetails />} />
              <Route path="/performance" element={<Performance />} />
              <Route path="/ipcrf" element={<Performance />} />
              <Route path="/readiness" element={<ReadinessChecker />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/education" element={<Education />} />
              <Route path="/eligibility" element={<Eligibility />} />
              <Route path="/training" element={<Training />} />
              <Route path="/experience" element={<Experience />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/ier" element={<TeacherIER />} />
              <Route path="/announcements" element={<TeacherAnnouncements />} />
            </Route>
          </Route>

          {/* ADMIN ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="teachers" element={<TeachersList />} />
              <Route path="teacher/:id" element={<TeacherDetails />} />
              <Route path="approvals" element={<Approvals />} />
              <Route path="documents" element={<AdminDocuments />} />
              <Route path="ier" element={<AdminIER />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="applications" element={<AdminApplications />} />
            </Route>
          </Route>

          {/* ASSESSOR ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["assessor"]} />}>
            <Route path="/assessor" element={<AssessorLayout />}>
              <Route path="dashboard" element={<AssessorDashboard />} />
              <Route path="reports" element={<AssessorReports />} />
              <Route path="teachers" element={<AssignedTeachers />} />
            </Route>
          </Route>

        </Routes>
      </Suspense>
    </Router>

  );
}

export default App;
