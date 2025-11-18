import MainLayout from "../layouts/MainLayout";
import { Link } from "react-router-dom";
import "./Dashboard.css";

export default function Dashboard() {
  return (
    <MainLayout>
      <h1>Dashboard</h1>
      <div className="dashboard-grid">
        <div className="card">
          <h3 className="dashboard-card-title">👤 Profile</h3>
          <p>Update your information.</p>
          <Link to="/profile" className="btn-primary">Open</Link>
        </div>
      </div>
    </MainLayout>
  );
}
