import "./TeacherSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiFileText,
  FiUser,
  FiChevronLeft,
  FiLogOut,
  FiCheckCircle,
  FiFolderPlus,
  FiTrendingUp,
  FiChevronDown,
  FiBell
} from "react-icons/fi";
import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "./ConfirmModal";

const DOCUMENT_CATEGORIES = [
  { key: "education", label: "Education", path: "/education", available: true },
  { key: "eligibility", label: "Eligibility", path: "/eligibility", available: true },
  { key: "training", label: "Training", path: "/training", available: true },
  { key: "experience", label: "Experience", path: "/experience", available: true },
  { key: "performance", label: "Performance", path: "/performance", available: true },
  { key: "achievements", label: "Achievements", path: "/achievements", available: true }
];

export default function TeacherSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutModal, setLogoutModal] = useState(false);
  const documentPaths = useMemo(
    () => DOCUMENT_CATEGORIES.filter((category) => category.available && category.path).map((category) => category.path),
    []
  );
  const shouldOpenDocuments = useMemo(
    () => documentPaths.some((path) => location.pathname.startsWith(path)),
    [documentPaths, location.pathname]
  );
  const [documentsOpen, setDocumentsOpen] = useState(shouldOpenDocuments);
  const isDocumentsActive = shouldOpenDocuments;

  useEffect(() => {
    if (!shouldOpenDocuments) {
      return;
    }

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setDocumentsOpen((prev) => (prev ? prev : true));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [shouldOpenDocuments]);


  return (
    <div className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      
      {/* Collapse Toggle */}
      <button
        className="toggle-btn"
        onClick={() => setCollapsed(!collapsed)}
      >
        <FiChevronLeft className={`toggle-icon ${collapsed ? "rotated" : ""}`} />
      </button>

      {/* Menu */}
      <ul className="menu-list">

        <li title="Dashboard" className={location.pathname === "/dashboard" ? "active" : ""}>
          <Link to="/dashboard" className="menu-link">
            <FiHome className="icon" />
            {!collapsed && <span className="label">Dashboard</span>}
          </Link>
        </li>

        <li title="Announcements" className={location.pathname === "/announcements" ? "active" : ""}>
          <Link to="/announcements" className="menu-link">
            <FiBell className="icon" />
            {!collapsed && <span className="label">Announcements</span>}
          </Link>
        </li>

        <li title="Readiness" className={location.pathname === "/readiness" ? "active" : ""}>
          <Link to="/readiness" className="menu-link">
            <FiCheckCircle className="icon" />
            {!collapsed && <span className="label">Readiness Checker</span>}
          </Link>
        </li>

        <li
          title="Add Documents"
          className={`has-children ${isDocumentsActive ? "active" : ""} ${documentsOpen ? "expanded" : ""}`}
        >
          <button
            type="button"
            className="menu-link menu-link-button"
            onClick={() => setDocumentsOpen((prev) => !prev)}
          >
            <FiFolderPlus className="icon" />
            {!collapsed && <span className="label">Add Documents</span>}
            {!collapsed && (
              <FiChevronDown className={`caret ${documentsOpen ? "open" : ""}`} />
            )}
          </button>

          <ul className={`submenu ${documentsOpen ? "show" : ""}`}>
            {DOCUMENT_CATEGORIES.map((category) => {
              if (category.available && category.path) {
                const active = location.pathname.startsWith(category.path);
                return (
                  <li key={category.key} className={active ? "active" : ""}>
                    <Link to={category.path} className="submenu-link">
                      <span className="bullet" />
                      <span className="label">{category.label}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={category.key} className="disabled">
                  <span className="submenu-link disabled">
                    <span className="bullet" />
                    <span className="label">{category.label}</span>
                    <span className="tag">Soon</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </li>

        <li title="Profile" className={location.pathname === "/profile" ? "active" : ""}>
          <Link to="/profile" className="menu-link">
            <FiUser className="icon" />
            {!collapsed && <span className="label">Profile</span>}
          </Link>
        </li>

        <li
          className={location.pathname === "/ier" ? "active" : ""}
          title="IER"
        >
          <Link to="/ier" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">IER</span>}
          </Link>
        </li>

      </ul>

      {/* Logout */}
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
