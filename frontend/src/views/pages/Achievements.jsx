import MainLayout from "../layouts/MainLayout";
import { Link } from "react-router-dom";

export default function Achievements() {
  return (
    <MainLayout>
      <h1 style={{ color: "#1E4C8A" }}>Achievements</h1>

      <Link to="/achievements/add" className="btn btn-primary mb-3">
        + Add Achievement
      </Link>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
        gap: "20px",
        marginTop: "20px"
      }}>

        <div className="card">
          <h3>📘 Training</h3>
          <p><strong>ICT Skills Enhancement</strong></p>
          <p>12 Hours | June 15, 2024</p>
        </div>

        <div className="card">
          <h3>🏆 Award</h3>
          <p><strong>Outstanding Teacher</strong></p>
          <p>March 10, 2023</p>
        </div>

      </div>
    </MainLayout>
  );
}
