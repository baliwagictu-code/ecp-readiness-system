// src/views/layouts/AssessorLayout.jsx
import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import AssessorSidebar from "../../components/AssessorSidebar";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import "./AssessorLayout.css";

export default function AssessorLayout() {
  const [collapsed, setCollapsed] = useState(false);

  // initialize from localStorage (assessor-specific key)
  useEffect(() => {
    const saved = localStorage.getItem("assessor-sidebar-collapsed");
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) {
        return;
      }

      setCollapsed((prev) => {
        const next = saved === "true";
        return prev === next ? prev : next;
      });
    });

    console.log("AssessorLayout init collapsed:", saved);

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="assessor-layout-wrapper">
      <AssessorSidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <Header collapsed={collapsed} />

      <main className={`assessor-main-content ${collapsed ? "collapsed" : ""}`}>
        <div className="assessor-content-area">
          <Outlet />
        </div>
      </main>

      <Footer collapsed={collapsed} />
    </div>
  );
}
