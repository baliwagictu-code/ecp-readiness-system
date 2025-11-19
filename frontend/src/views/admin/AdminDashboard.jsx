import "./AdminDashboard.css";
import { Bar, Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";

// Register chart components
ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export default function AdminDashboard() {

  // Mock stats for now
  const stats = {
    totalTeachers: 48,
    pendingApprovals: 12,
    avgReadiness: 68,
    ipcrfSubmitted: 34,
  };

  // Bar chart data
  const readinessData = {
    labels: ["Proficient", "Highly Proficient", "Distinguished"],
    datasets: [{
      label: "Teachers",
      data: [22, 15, 11],
      backgroundColor: ["#1e4c8a", "#4b7fc0", "#89b5f2"],
    }],
  };

  // Pie chart data
  const approvalData = {
    labels: ["Approved", "Pending"],
    datasets: [{
      data: [36, 12],
      backgroundColor: ["#1e4c8a", "#d9534f"],
    }],
  };

  return (
    <div className="admin-dashboard-container">

      <h1>Admin Dashboard</h1>
      <p className="subtitle">Overview of teacher readiness and approvals</p>

      {/* Stats Cards */}
      <div className="stats-grid">

        <div className="stat-card">
          <h2>{stats.totalTeachers}</h2>
          <p>Total Teachers</p>
        </div>

        <div className="stat-card">
          <h2>{stats.pendingApprovals}</h2>
          <p>Pending Approvals</p>
        </div>

        <div className="stat-card">
          <h2>{stats.avgReadiness}%</h2>
          <p>Avg Readiness</p>
        </div>

        <div className="stat-card">
          <h2>{stats.ipcrfSubmitted}</h2>
          <p>IPCRF Submitted</p>
        </div>

      </div>

      {/* Charts */}
      <div className="charts-grid">

        <div className="chart-card">
          <h3>Readiness Distribution</h3>
          <Bar data={readinessData} />
        </div>

        <div className="chart-card">
          <h3>Approval Breakdown</h3>
          <Pie data={approvalData} />
        </div>

      </div>

    </div>
  );
}
