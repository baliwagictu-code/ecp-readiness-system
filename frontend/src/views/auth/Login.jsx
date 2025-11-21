import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

// HARDCODED ACCOUNTS FOR NOW
const USERS = {
  "teacher@deped.gov.ph": {
    password: "teacher123",
    role: "teacher"
  },
  "admin@deped.gov.ph": {
    password: "admin123",
    role: "admin"
  },
  "assessor@deped.gov.ph": {
    password: "assessor123",
    role: "assessor"
  }
};

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();

    const user = USERS[email];

    // Check if email exists
    if (!user) {
      setError("Invalid email or password.");
      return;
    }

    // Check password
    if (user.password !== password) {
      setError("Invalid email or password.");
      return;
    }

    // Store login session
    localStorage.setItem("userEmail", email);
    localStorage.setItem("role", user.role);

    // Redirect by role
    if (user.role === "teacher") navigate("/dashboard");
    if (user.role === "admin") navigate("/admin/dashboard");
    if (user.role === "assessor") navigate("/assessor/dashboard");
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
            placeholder="Email address"
            required
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            className="login-input"
            placeholder="Password"
            required
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="login-error">{error}</p>}

          <button className="login-btn" type="submit">
            Login
          </button>
        </form>

        <p className="login-footer">© DepEd 2025</p>
      </div>
    </div>
  );
}
