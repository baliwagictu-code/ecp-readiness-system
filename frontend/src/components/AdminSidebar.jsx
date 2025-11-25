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
  FiFileText
} from "react-icons/fi";
import { useState } from "react";
import ConfirmModal from "./ConfirmModal";


export default function AdminSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutModal, setLogoutModal] = useState(false);

  return (
    <div className={`sidebar ${collapsed ? "collapsed" : ""}`}>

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

        <li title="Approvals" className={location.pathname === "/admin/approvals" ? "active" : ""}>
          <Link to="/admin/approvals" className="menu-link">
            <FiCheckCircle className="icon" />
            {!collapsed && <span className="label">Approvals</span>}
          </Link>
        </li>

        <li className={location.pathname === "/admin/documents" ? "active" : ""}
          title="Required Documents"
        >
          <Link to="/admin/documents" className="menu-link">
            <FiFolder className="icon" />
            {!collapsed && <span className="label">Documents</span>}
          </Link>
        </li>

        <li
          className={location.pathname === "/admin/ier" ? "active" : ""}
          title="IER Report"
        >
          <Link to="/admin/ier" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">IER</span>}
          </Link>
        </li>

      </ul>

      <button 
        title="Logout"
        className="logout-btn"
        onClick={() => navigate("/")}
      >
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
