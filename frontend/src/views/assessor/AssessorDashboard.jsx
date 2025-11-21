// src/views/assessor/AssessorDashboard.jsx
import "./AssessorDashboard.css";
import { Link } from "react-router-dom";

// mock assigned teachers summary
const assignedMock = [
  { id: 1, name: "Juan Dela Cruz", position: "Teacher II", status: "Pending", readiness: 62 },
  { id: 2, name: "Maria Santos", position: "Teacher I", status: "Completed", readiness: 76 },
  { id: 3, name: "Ana Reyes", position: "Master Teacher I", status: "Pending", readiness: 91 },
];

export default function AssessorDashboard() {
  return (
    <div className="assessor-dashboard">
      <h1>Assessor Dashboard</h1>
      <p className="subtitle">Assigned teachers & quick access for scoring COI / NCOI</p>

      <div className="cards-grid">
        <div className="card">
          <h3>Assigned Teachers</h3>
          <p className="big">{assignedMock.length}</p>
        </div>

        <div className="card">
          <h3>Pending Assessments</h3>
          <p className="big">{assignedMock.filter(t => t.status === "Pending").length}</p>
        </div>

        <div className="card">
          <h3>Average Readiness</h3>
          <p className="big">{Math.round(assignedMock.reduce((s,t)=>s+t.readiness,0)/assignedMock.length)}%</p>
        </div>
      </div>

      <h2 className="section-title">Assigned Teachers</h2>
      <div className="assigned-list">
        {assignedMock.map(t => (
          <div className="teacher-row" key={t.id}>
            <div>
              <strong>{t.name}</strong>
              <div className="small">{t.position}</div>
            </div>

            <div className="right">
              <div className={`status ${t.status.toLowerCase()}`}>{t.status}</div>
              <Link to={`/assessor/assess/${t.id}`} className="btn">Assess</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
