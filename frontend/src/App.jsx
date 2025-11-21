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
import AddAchievement from "./views/teacher/AddAchievement";
import AchievementDetails from "./views/teacher/AchievementDetails";
import IPCRFUpload from "./views/teacher/IPCRFUpload";
import ReadinessChecker from "./views/teacher/ReadinessChecker";
import Profile from "./views/teacher/Profile";
import Documents from "./views/teacher/Documents";
import TeacherIER from "./views/teacher/TeacherIER";

// ADMIN PAGES
import AdminDashboard from "./views/admin/AdminDashboard";
import TeachersList from "./views/admin/TeachersList";
import TeacherDetails from "./views/admin/TeacherDetails";
import Approvals from "./views/admin/Approvals";
import AdminDocuments from "./views/admin/AdminDocuments";
import AdminIER from "./views/admin/AdminIER";

// ASSESSOR PAGES
import AssessorDashboard from "./views/assessor/AssessorDashboard";
import AssignTeachers from "./views/assessor/AssignTeachers"; // NEW
import AssessTeacher from "./views/assessor/AssessTeacher";
import ScoreCOI from "./views/assessor/ScoreCOI";
import AssessorReports from "./views/assessor/AssessorReports"; // NEW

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
              <Route path="/add-achievement" element={<AddAchievement />} />
              <Route path="/achievement/:id" element={<AchievementDetails />} />
              <Route path="/ipcrf" element={<IPCRFUpload />} />
              <Route path="/readiness" element={<ReadinessChecker />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/ier" element={<TeacherIER />} />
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
            </Route>
          </Route>

          {/* ASSESSOR ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={["assessor"]} />}>
            <Route path="/assessor" element={<AssessorLayout />}>
              <Route path="dashboard" element={<AssessorDashboard />} />
              <Route path="teachers" element={<AssignTeachers />} />
              <Route path="assess/:id" element={<AssessTeacher />} />
              <Route path="score-coi/:id" element={<ScoreCOI />} />
              <Route path="reports" element={<AssessorReports />} />
            </Route>
          </Route>

        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
