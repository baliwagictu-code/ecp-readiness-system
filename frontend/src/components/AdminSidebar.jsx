import "./AdminSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  FiUsers, 
  FiHome, 
  FiClipboard, 
  FiCheckCircle,
  FiChevronLeft,
  FiLogOut,
  FiFolder,
  FiFileText,
  FiSettings,
  FiUserCheck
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

        <li className={location.pathname === "/admin/dashboard" ? "active" : ""}>
          <Link to="/admin/dashboard" className="menu-link">
            <FiHome className="icon" />
            {!collapsed && <span className="label">Dashboard</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/teachers" ? "active" : ""}>
          <Link to="/admin/teachers" className="menu-link">
            <FiUsers className="icon" />
            {!collapsed && <span className="label">Teachers</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/assign-teachers" ? "active" : ""}>
          <Link to="/admin/assign-teachers" className="menu-link">
            <FiUserCheck className="icon" />
            {!collapsed && <span className="label">Assign Teachers</span>}
          </Link>
        </li>

        <li title="Assessments" className={location.pathname === "/admin/assessments" ? "active" : ""}>
          <Link to="/admin/assessments" className="menu-link">
            <FiClipboard className="icon" />
            {!collapsed && <span className="label">Assessments</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/documents" ? "active" : ""}>
          <Link to="/admin/documents" className="menu-link">
            <FiFolder className="icon" />
            {!collapsed && <span className="label">Documents</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/document-settings" ? "active" : ""}>
          <Link to="/admin/document-settings" className="menu-link">
            <FiSettings className="icon" />
            {!collapsed && <span className="label">Doc Settings</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/ier" ? "active" : ""}>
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
