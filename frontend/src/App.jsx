import { BrowserRouter, Routes, Route } from "react-router-dom";

// Pages
import Login from "./views/pages/Login";
import Dashboard from "./views/pages/Dashboard";
import Profile from "./views/pages/Profile";
import Achievements from "./views/pages/Achievements";
import AddAchievement from "./views/pages/AddAchievement";
import IPCRFUpload from "./views/pages/IPCRFUpload";
import ReadinessChecker from "./views/pages/ReadinessChecker";
import ReadinessResult from "./views/pages/ReadinessResult";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Landing Page */}
        <Route path="/" element={<Login />} />

        {/* Core Pages */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />

        {/* Achievements */}
        <Route path="/achievements" element={<Achievements />} />
        <Route path="/achievements/add" element={<AddAchievement />} />

        {/* IPCRF */}
        <Route path="/ipcrf" element={<IPCRFUpload />} />

        {/* Readiness */}
        <Route path="/readiness" element={<ReadinessChecker />} />
        <Route path="/readiness/result" element={<ReadinessResult />} />

      </Routes>
    </BrowserRouter>
  );
}
