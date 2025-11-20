import "./Dashboard.css";
import { Link } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

// Donut chart data
const donutData = [
  { name: "Domain 1", value: 5 },
  { name: "Domain 2", value: 3 },
  { name: "Domain 3", value: 2 },
  { name: "Domain 4", value: 1 }
];

const COLORS = ["#1E4C8A", "#2F74C0", "#4D9DE0", "#76B1E5"];

function AchievementDonut() {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={donutData}
          cx="50%"
          cy="50%"
          innerRadius={45}
          outerRadius={70}
          dataKey="value"
        >
          {donutData.map((entry, index) => (
            <Cell key={index} fill={COLORS[index]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

const ipcrfData = [
  { year: "2021", rating: 4.1 },
  { year: "2022", rating: 4.3 },
  { year: "2023", rating: 4.2 },
  { year: "2024", rating: 4.4 }
];

function IPCRFLine() {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={ipcrfData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="year" />
        <YAxis domain={[3.5, 5]} />
        <Tooltip />
        <Line type="monotone" dataKey="rating" stroke="#1E4C8A" strokeWidth={3} />
      </LineChart>
    </ResponsiveContainer>
  );
}


export default function Dashboard() {
  const userEmail = localStorage.getItem("userEmail");

  return (
    <div className="dashboard-container">

        <h1 className="dashboard-title">Welcome, {userEmail}</h1>
        <p className="dashboard-subtitle">
          Here is your current progress in the ECP Readiness System.
        </p>

        {/* TOP GRID: CARDS */}
        <div className="dashboard-grid">

          <div className="card">
            <h3 className="card-title">Achievements</h3>
            <p className="card-value">12</p>
            <Link to="/achievements" className="card-btn">View</Link>
          </div>

          <div className="card">
            <h3 className="card-title">Required (Next Rank)</h3>
            <p className="card-value">20</p>
            <Link to="/readiness" className="card-btn">Check Requirements</Link>
          </div>

          <div className="card">
            <h3 className="card-title">IPCRF Rating</h3>
            <p className="card-value">4.3</p>
            <Link to="/ipcrf" className="card-btn">Upload/View</Link>
          </div>

          <div className="card">
            <h3 className="card-title">Readiness</h3>
            <p className="card-value status-good">62%</p>
            <Link to="/readiness" className="card-btn">Analyze</Link>
          </div>

        </div>

        {/* LATEST ACHIEVEMENTS SECTION */}
        <div className="section">
          <h2 className="section-title">Latest Achievements</h2>

          <div className="achievement-list">
            <div className="achievement-item">
              <span>🏅 Attended National Webinar on Literacy</span>
              <span className="achievement-date">Jan 22, 2025</span>
            </div>

            <div className="achievement-item">
              <span>📄 Completed LAC Session 3</span>
              <span className="achievement-date">Jan 15, 2025</span>
            </div>

            <div className="achievement-item">
              <span>🎓 Training: Advanced PPST Understanding</span>
              <span className="achievement-date">Jan 9, 2025</span>
            </div>
          </div>

          <Link to="/achievements" className="section-btn">See All Achievements</Link>
        </div>

        {/* CHARTS SECTION */}
        <div className="charts-grid">

          {/* Readiness Progress Bar */}
          <div className="chart-card">
            <h3 className="chart-title">Promotion Readiness</h3>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: "62%" }}>62%</div>
            </div>
          </div>

          {/* Achievement Donut Chart */}
          <div className="chart-card">
            <h3 className="chart-title">Achievements by Category</h3>
            <AchievementDonut />
          </div>

          {/* IPCRF Trend Chart */}
          <div className="chart-card">
            <h3 className="chart-title">IPCRF Rating Trend</h3>
            <IPCRFLine />
          </div>

        </div>


        {/* READINESS SUMMARY SECTION */}
        <div className="section">
          <h2 className="section-title">Promotion Readiness Summary</h2>

          <div className="readiness-box">
            <p>You are currently <strong>62% ready</strong> for Master Teacher I.</p>
            <p>Needed to qualify:</p>

            <ul className="needed-list">
              <li>✔ Add 8 more PPST-aligned achievements</li>
              <li>✔ Maintain IPCRF rating of 4.0+</li>
              <li>✔ Upload missing certificates</li>
            </ul>
          </div>

          <Link to="/readiness" className="section-btn">View Full Analysis</Link>
        </div>

    </div>
  );
}
