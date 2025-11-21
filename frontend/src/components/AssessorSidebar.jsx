import "./AssessorSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiHome, FiUsers, FiFileText, FiLogOut, FiChevronLeft } from "react-icons/fi";

export default function AssessorSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className={`sidebar ${collapsed ? "collapsed" : ""}`}>

      {/* Toggle Button */}
      <button className="toggle-btn" onClick={() => setCollapsed(!collapsed)}>
        <FiChevronLeft className={`toggle-icon ${collapsed ? "rotated" : ""}`} />
      </button>

      <ul className="menu-list">

        <li title="Dashboard" className={location.pathname === "/assessor/dashboard" ? "active" : ""}>
          <Link to="/assessor/dashboard" className="menu-link">
            <FiHome className="icon" />
            {!collapsed && <span className="label">Dashboard</span>}
          </Link>
        </li>

        <li title="Assigned Teachers" className={location.pathname === "/assessor/teachers" ? "active" : ""}>
          <Link to="/assessor/teachers" className="menu-link">
            <FiUsers className="icon" />
            {!collapsed && <span className="label">Assigned Teachers</span>}
          </Link>
        </li>

        <li title="Reports" className={location.pathname === "/assessor/reports" ? "active" : ""}>
          <Link to="/assessor/reports" className="menu-link">
            <FiFileText className="icon" />
            {!collapsed && <span className="label">Reports</span>}
          </Link>
        </li>

      </ul>

      {/* Logout Button */}
      <button 
        title="Logout"
        className="logout-btn"
        onClick={() => navigate("/")}
      >
        <FiLogOut className="icon" />
        {!collapsed && <span className="label">Logout</span>}
      </button>
    </div>
  );
}
