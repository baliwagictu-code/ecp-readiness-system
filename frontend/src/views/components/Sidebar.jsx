import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import "./Sidebar.css";

export default function Sidebar() {
  const location = useLocation();
  
  // Persistent collapse state using localStorage
  const [collapsed, setCollapsed] = useState(
    localStorage.getItem("sidebar-collapsed") === "true"
  );

  function toggleSidebar() {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem("sidebar-collapsed", newState);

    // Adjust layout margin
    setTimeout(() => {
      const content = document.getElementById("content-area");
      const header = document.querySelector(".header");
      const footer = document.querySelector(".footer");

      if (content) content.style.marginLeft = newState ? "70px" : "240px";
      if (header) header.style.left = newState ? "70px" : "240px";
      if (footer) footer.style.left = newState ? "70px" : "240px";
    }, 10);
  }

  const isActive = (path) => location.pathname === path;

  return (
    <div className={`sidebar ${collapsed ? "collapsed" : ""}`}>

      <button className="sidebar-toggle" onClick={toggleSidebar}>
        {collapsed ? "➡️" : "⬅️ Collapse"}
      </button>

      {/* Menu Items */}
      <SidebarItem to="/dashboard" icon="📊" label="Dashboard" active={isActive("/dashboard")} collapsed={collapsed} />
      <SidebarItem to="/profile" icon="👤" label="Profile" active={isActive("/profile")} collapsed={collapsed} />
      <SidebarItem to="/achievements" icon="🏅" label="Achievements" active={isActive("/achievements")} collapsed={collapsed} />
      <SidebarItem to="/ipcrf" icon="📄" label="IPCRF" active={isActive("/ipcrf")} collapsed={collapsed} />
      <SidebarItem to="/readiness" icon="⭐" label="Readiness" active={isActive("/readiness")} collapsed={collapsed} />

      {/* Logout */}
      <button
        className="logout-btn"
        onClick={() => {
          localStorage.clear();
          window.location.href = "/";
        }}
      >
        🚪 {!collapsed && "Logout"}
      </button>

    </div>
  );
}


/* Reusable Menu Component */
function SidebarItem({ to, icon, label, active, collapsed }) {
  return (
    <Link to={to} className={`menu-item ${active ? "active" : ""}`}>
      <span className="icon">{icon}</span>
      <span className="label">{label}</span>
    </Link>
  );
}
