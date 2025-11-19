import "./TeacherSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiHome, FiBook, FiPlusCircle, FiFileText, FiUser, FiChevronLeft } from "react-icons/fi";

export default function TeacherSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();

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

        <li title="Achievements" className={location.pathname === "/achievements" ? "active" : ""}>
          <Link to="/achievements" className="menu-link">
            <FiBook className="icon" />
            {!collapsed && <span className="label">Achievements</span>}
          </Link>
        </li>

        <li title="Add Achievement" className={location.pathname === "/add-achievement" ? "active" : ""}>
          <Link to="/add-achievement" className="menu-link">
            <FiPlusCircle className="icon" />
            {!collapsed && <span className="label">Add Achievement</span>}
          </Link>
        </li>

        <li title="IPCRF Upload" className={location.pathname === "/ipcrf" ? "active" : ""}>
          <Link to="/ipcrf" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">IPCRF Upload</span>}
          </Link>
        </li>

        <li title="Readiness" className={location.pathname === "/readiness" ? "active" : ""}>
          <Link to="/readiness" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">Readiness Checker</span>}
          </Link>
        </li>

        <li title="Profile" className={location.pathname === "/profile" ? "active" : ""}>
          <Link to="/profile" className="menu-link">
            <FiUser className="icon" />
            {!collapsed && <span className="label">Profile</span>}
          </Link>
        </li>

      </ul>

      {/* Logout */}
      <button
        className="logout-btn"
        title="Logout"
        onClick={() => {
          localStorage.clear();
          navigate("/");
        }}
      >
        <FiUser className="icon" />
        {!collapsed && <span className="label">Logout</span>}
      </button>

    </div>
  );
}
