import "./Header.css";
import { useNavigate } from "react-router-dom";

export default function Header({ collapsed }) {
  const navigate = useNavigate();

  const email = localStorage.getItem("userEmail") || "";
  const role = localStorage.getItem("role") || "teacher";

  const userName = email.split("@")[0].replace(".", " ").toUpperCase();
  const roleLabel = role === "admin" ? "Administrator" : "Teacher";

  return (
    <header className={`header ${collapsed ? "collapsed" : ""}`}>
      
      {/* Left side (space filler to align with sidebar) */}
      <div className="header-left">
        <h2 className="header-title">ECP Readiness System</h2>
      </div>

      {/* Right side */}
      <div className="header-right">

        {/* Role Badge */}
        <span className={`role-badge ${role}`}>
          {roleLabel}
        </span>

        {/* Username */}
        <span className="user-name">
          {userName}
        </span>

        {/* Avatar dropdown */}
        <div className="avatar-wrapper">
          <div className="avatar-circle">
            {userName.charAt(0)}
          </div>

          <div className="dropdown-menu">
            <button onClick={() => navigate("/profile")}>
              Profile
            </button>
            <button onClick={() => {
              localStorage.clear();
              navigate("/");
            }}>
              Logout
            </button>
          </div>
        </div>

      </div>
    </header>
  );
}
