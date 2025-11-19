import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const isAdmin = email.includes("admin");

  function handleLogin(e) {
    e.preventDefault();
    localStorage.setItem("userEmail", email);
    localStorage.setItem("role", isAdmin ? "admin" : "teacher");
    
    if (isAdmin) {
  navigate("/admin/dashboard");
} else {
  navigate("/dashboard");
}

  }

  return (
    <div className="login-container">
      <div className="login-box">

        <h1 className="login-title">ECP Readiness System</h1>
        <p className="login-subtitle">Teacher Promotion Readiness Portal</p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            className="login-input"
            placeholder="Enter your DepEd email"
            required
            onChange={(e) => setEmail(e.target.value)}
          />

          <button className="login-btn" type="submit">
            Login
          </button>
        </form>

        <p className="login-footer">© DepEd 2025</p>
      </div>
    </div>
  );
}
