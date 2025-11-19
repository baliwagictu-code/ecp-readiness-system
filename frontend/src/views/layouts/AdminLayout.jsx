import { Outlet } from "react-router-dom";
import { useState } from "react";
import AdminSidebar from "../../components/AdminSidebar";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import "./AdminLayout.css";

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="layout-wrapper">

      {/* Sidebar */}
      <AdminSidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Header */}
      <Header collapsed={collapsed} />

      {/* Main Content */}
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
