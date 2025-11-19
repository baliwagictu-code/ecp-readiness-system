import "./AdminSidebar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiHome, FiUsers, FiCheckCircle, FiChevronLeft, FiLogOut } from "react-icons/fi";

export default function AdminSidebar({ collapsed, setCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();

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

      </ul>

      <button
        className="logout-btn"
        title="Logout"
        onClick={() => {
          localStorage.clear();
          navigate("/");
        }}
      >
        <FiLogOut className="icon" />
        {!collapsed && <span className="label">Logout</span>}
      </button>

    </div>
  );
}
