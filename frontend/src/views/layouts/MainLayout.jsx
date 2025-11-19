import { Outlet } from "react-router-dom";
import { useState } from "react";
import TeacherSidebar from "../../components/TeacherSidebar";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import "./MainLayout.css";

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(
    localStorage.getItem("sidebar-collapsed") === "true"
  );

  return (
    <div className="layout-wrapper">

      {/* Sidebar */}
      <TeacherSidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Header */}
      <Header collapsed={collapsed} />

      {/* Main Content Wrapper */}
      <div className={`main-content ${collapsed ? "collapsed" : ""}`}>
        <div className="content-area">
          <Outlet />
        </div>
      </div>

      {/* Footer */}
      <Footer collapsed={collapsed} />
    </div>
  );
}
