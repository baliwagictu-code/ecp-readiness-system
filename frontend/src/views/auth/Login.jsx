import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email,
        password
      });

      const user = res.data.user;

      // Save session data
      localStorage.setItem("userEmail", user.email);
      localStorage.setItem("userId", user.id);     // ⭐ critical
      localStorage.setItem("role", user.role);
      localStorage.setItem("token", res.data.token);
      if (user.positionCode) {
        localStorage.setItem("currentPositionCode", user.positionCode);
      }

      // Redirect based on role
      if (user.role === "teacher") navigate("/dashboard");
      if (user.role === "admin") navigate("/admin/dashboard");
      if (user.role === "assessor") navigate("/assessor/dashboard");

    } catch (err) {
      console.log(err);
      setError(err.response?.data?.message || "Invalid email or password.");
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

          <button className="login-btn" type="submit">Login</button>
        </form>

        <p className="login-footer">© DepEd 2025</p>
      </div>
    </div>
  );
}
