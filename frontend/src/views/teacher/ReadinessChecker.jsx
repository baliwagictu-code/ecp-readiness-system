import "./ReadinessChecker.css";
import { ResponsiveContainer, RadialBarChart, RadialBar } from "recharts";

// Mock Data (replace with backend later)
const readinessScore = 62;

const requirements = [
  { label: "Achievements Completed", value: 12, required: 20 },
  { label: "IPCRF Rating", value: 4.3, required: 4.0 },
  { label: "PPST Indicators", value: 18, required: 24 }
];

const missingItems = [
  "Add 8 more PPST-aligned achievements.",
  "Submit missing certificates related to Domain 4.",
  "Engage in at least 1 more LAC session.",
];

const chartData = [
  { name: "Readiness", value: readinessScore, fill: "#1e4c8a" }
];

export default function ReadinessChecker() {
  return (
    <div className="readiness-container">
      <h1 className="readiness-title">Promotion Readiness Check</h1>
      <p className="readiness-subtitle">Based on your achievements, IPCRF rating, and PPST indicators.</p>

      <div className="readiness-top">
        <div className="radial-chart-card">
          <h3 className="chart-title">Overall Readiness</h3>

          <ResponsiveContainer width="100%" height={220}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="90%"
              barSize={20}
              data={chartData}
              startAngle={180}
              endAngle={0}
            >
              <RadialBar dataKey="value" cornerRadius={10} />
            </RadialBarChart>
          </ResponsiveContainer>

          <div className="score-text">{readinessScore}%</div>
        </div>

        <div className="summary-card">
          <h3>Target Position</h3>
          <p className="summary-target">Master Teacher I</p>

          <h3>Summary</h3>
          <ul className="summary-list">
            <li>You have completed <strong>12/20</strong> required achievements.</li>
            <li>Your IPCRF rating meets the required 4.0+.</li>
            <li>You have <strong>18/24</strong> needed PPST indicators.</li>
          </ul>
        </div>
      </div>

      <h2 className="section-title">Requirements Breakdown</h2>
      <div className="requirements-grid">
        {requirements.map((r, index) => (
          <div className="req-card" key={index}>
            <h4>{r.label}</h4>
            <p className="req-value">{r.value} / {r.required}</p>
            <div className="req-progress">
              <div
                className="req-progress-fill"
                style={{ width: `${(r.value / r.required) * 100}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="section-title">What You Still Need</h2>
      <div className="missing-card">
        {missingItems.length === 0 ? (
          <p className="empty-state">No missing requirements. Great job!</p>
        ) : (
          <ul>
            {missingItems.map((item, index) => (
              <li key={index}>✔ {item}</li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="section-title">Recommendations</h2>
      <div className="recommendation-card">
        <p>To increase readiness, focus on the following:</p>
        <ul>
          <li>Attend 1-2 professional development trainings this quarter.</li>
          <li>Upload all missing certificates to your Achievements section.</li>
          <li>Align future achievements with PPST Domains where you are missing indicators.</li>
        </ul>
      </div>
    </div>
  );
}
