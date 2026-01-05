import "./AdminSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiUsers,
  FiHome,
  FiChevronLeft,
  FiLogOut,
  FiFolder,
  FiFileText,
  FiBell,
<<<<<<< HEAD
  FiClipboard
=======
  FiCheckSquare
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
} from "react-icons/fi";
import { useState } from "react";
import ConfirmModal from "./ConfirmModal";

export default function AdminSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutModal, setLogoutModal] = useState(false);

  return (
    <div className={`sidebar ${collapsed ? "collapsed" : ""}`}>

      {/* Collapse toggle */}
      <button className="toggle-btn" onClick={() => setCollapsed(!collapsed)}>
        <FiChevronLeft className={`toggle-icon ${collapsed ? "rotated" : ""}`} />
      </button>

      <ul className="menu-list">

        <li title="Dashboard" className={location.pathname === "/admin/dashboard" ? "active" : ""}>
          <Link to="/admin/dashboard" className="menu-link">
            <FiHome className="icon" />
            {!collapsed && <span className="label">Dashboard</span>}
          </Link>
        </li>

        <li title="Teachers" className={location.pathname === "/admin/teachers" ? "active" : ""}>
          <Link to="/admin/teachers" className="menu-link">
            <FiUsers className="icon" />
            {!collapsed && <span className="label">Teachers</span>}
          </Link>
        </li>

        <li title="Documents" className={location.pathname === "/admin/documents" ? "active" : ""}>
          <Link to="/admin/documents" className="menu-link">
            <FiFolder className="icon" />
            {!collapsed && <span className="label">Documents</span>}
          </Link>
        </li>

<<<<<<< HEAD
        <li className={location.pathname === "/admin/announcements" ? "active" : ""}>
=======
        <li title="Applications" className={location.pathname === "/admin/applications" ? "active" : ""}>
          <Link to="/admin/applications" className="menu-link">
            <FiCheckSquare className="icon" />
            {!collapsed && <span className="label">Applications</span>}
          </Link>
        </li>

        <li title="Announcements" className={location.pathname === "/admin/announcements" ? "active" : ""}>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          <Link to="/admin/announcements" className="menu-link">
            <FiBell className="icon" />
            {!collapsed && <span className="label">Announcements</span>}
          </Link>
        </li>

<<<<<<< HEAD
        <li className={location.pathname === "/admin/applications" ? "active" : ""}>
          <Link to="/admin/applications" className="menu-link">
            <FiClipboard className="icon" />
            {!collapsed && <span className="label">Applications</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/ier" ? "active" : ""}>
=======
        <li title="IER" className={location.pathname === "/admin/ier" ? "active" : ""}>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          <Link to="/admin/ier" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">IER</span>}
          </Link>
        </li>
      </ul>

      {/* Logout */}
      <button className="logout-btn" onClick={() => setLogoutModal(true)}>
        <FiLogOut className="icon" />
        {!collapsed && <span className="label">Logout</span>}
      </button>

      <ConfirmModal
        open={logoutModal}
        title="Confirm Logout"
        message="Are you sure you want to log out?"
        onCancel={() => setLogoutModal(false)}
        onConfirm={() => {
          localStorage.clear();
          navigate("/");
        }}
      />
    </div>
  );
}
