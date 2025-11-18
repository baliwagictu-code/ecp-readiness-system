import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  function handleLogin(e) {
    e.preventDefault();
    localStorage.setItem("userEmail", email);
    navigate("/dashboard");
  }

  return (
    <div style={{
      maxWidth: "400px",
      margin: "120px auto",
      padding: "30px",
      background: "white",
      borderRadius: "12px",
      border: "1px solid #E1E4E8",
      boxShadow: "0 4px 12px rgba(0,0,0,0.05)"
    }}>
      <h2 style={{ textAlign: "center", marginBottom: "20px", color: "#1E4C8A" }}>
        ECP Readiness System
      </h2>

      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Enter DepEd Email"
          className="form-control mb-3"
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <button className="btn btn-primary w-100">
          Enter System
        </button>
      </form>

    </div>
  );
}
