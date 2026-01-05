import "./Header.css";
import { useNavigate } from "react-router-dom";
import { clearAuthSession, getAuthEmail, getAuthRole } from "../services/authStorage";

export default function Header({ collapsed }) {
  const navigate = useNavigate();

  const email = getAuthEmail() || "";
  const role = getAuthRole() || "teacher";

  const userName = email.split("@")[0].replace(".", " ").toUpperCase();

  // Proper role labels
  const roleLabels = {
    teacher: "Teacher",
    admin: "Administrator",
    assessor: "Assessor",
  };

  const roleLabel = roleLabels[role] || "User";

  return (
    <header className={`header ${collapsed ? "collapsed" : ""}`}>
      
      {/* Left Title */}
      <div className="header-left">
        <h2 className="header-title">ECP Readiness System</h2>
      </div>

      {/* Right Section */}
      <div className="header-right">

        {/* Role Badge */}
        <span className={`role-badge ${role}`}>
          {roleLabel}
        </span>

        {/* Username */}
        <span className="user-name">
          {userName}
        </span>

        {/* Avatar / Dropdown */}
        <div className="avatar-wrapper">
          <div className="avatar-circle">
            {userName.charAt(0)}
          </div>

          <div className="dropdown-menu">
            <button onClick={() => navigate("/profile")}>
              Profile
            </button>
            <button
              onClick={() => {
                clearAuthSession();
                navigate("/");
              }}
            >
              Logout
            </button>
          </div>
        </div>

      </div>
    </header>
  );
}
