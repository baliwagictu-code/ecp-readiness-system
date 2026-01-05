import "./AdminDashboard.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
import { listTeachers } from "../../services/adminTeacherApi";
import { getPositionLabel, POSITION_TITLES } from "../../constants/positionTitles";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const POSITION_CODES = POSITION_TITLES.map((item) => item.code);

function getDisplayName(teacher) {
  const name = [teacher.firstName, teacher.middleName, teacher.lastName].filter(Boolean).join(" ");
  if (name) return name;
  if (teacher.name) return teacher.name;
  return teacher.email?.split("@")[0] || "Unnamed";
}

function safeScore(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function bucketReadiness(score) {
  if (score >= 85) return "85%+";
  if (score >= 70) return "70-84%";
  if (score >= 40) return "40-69%";
  return "<40%";
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teachers, setTeachers] = useState([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await listTeachers();
        const rows = Array.isArray(res.data) ? res.data : [];
        setTeachers(rows);
      } catch (err) {
        console.error(err);
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const metrics = useMemo(() => {
    const total = teachers.length;
    const pending = teachers.filter((t) => (t.status || "").toLowerCase().includes("pending")).length;
    const approved = teachers.filter((t) => (t.status || "").toLowerCase().includes("approved")).length;
    const active = teachers.filter((t) => (t.status || "").toLowerCase().includes("active")).length;
    const schoolSet = new Set(teachers.map((t) => t.school).filter(Boolean));
    const readinessValues = teachers.map((t) => safeScore(t.readiness ?? t.readiness_score ?? t.readinessScore));
    const readinessAvg = readinessValues.length
      ? (readinessValues.reduce((sum, val) => sum + val, 0) / readinessValues.length).toFixed(1)
      : "0.0";

    const bucketCounts = teachers.reduce((acc, t) => {
      const bucket = bucketReadiness(safeScore(t.readiness ?? t.readiness_score ?? t.readinessScore));
      acc[bucket] = (acc[bucket] || 0) + 1;
      return acc;
    }, {});

    const positionCounts = teachers.reduce((acc, t) => {
      const code = (t.positionCode || "").toUpperCase();
      const key = code || "UNSPECIFIED";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const schoolCounts = teachers.reduce((acc, t) => {
      if (!t.school) return acc;
      acc[t.school] = (acc[t.school] || 0) + 1;
      return acc;
    }, {});

    const readinessBuckets = ["85%+", "70-84%", "40-69%", "<40%"].map((bucket) => bucketCounts[bucket] || 0);
    const approvals = [approved, pending, Math.max(0, total - approved - pending)];

    const schoolList = Object.entries(schoolCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([school, count]) => ({ school, count }));

    return {
      total,
      pending,
      approved,
      active,
      schoolCount: schoolSet.size,
      readinessAvg,
      readinessBuckets,
      approvals,
      positionCounts,
      schoolList
    };
  }, [teachers]);

  const readinessData = {
    labels: ["85%+", "70-84%", "40-69%", "<40%"],
    datasets: [{
      label: "Teachers",
      data: metrics.readinessBuckets,
      backgroundColor: ["#0ea5e9", "#22c55e", "#f59e0b", "#ef4444"],
      borderRadius: 8,
      barThickness: 24
    }]
  };

  const approvalData = {
    labels: ["Approved", "Pending", "Other"],
    datasets: [{
      data: metrics.approvals,
      backgroundColor: ["#22c55e", "#f59e0b", "#cbd5e1"],
      borderWidth: 0,
    }]
  };

  const positionData = useMemo(() => {
    const base = POSITION_TITLES.map(({ code, label }) => ({
      code,
      label,
      count: metrics.positionCounts[code] || 0
    }));

    const unspecifiedCount = metrics.positionCounts.UNSPECIFIED || 0;
    return unspecifiedCount > 0 ? [...base, { code: "UNSPECIFIED", label: "Unspecified", count: unspecifiedCount }] : base;
  }, [metrics.positionCounts]);

  const recent = useMemo(() => teachers.slice(0, 6), [teachers]);

  return (
    <div className="admin-dashboard-shell">
      <div className="admin-dashboard-hero">
        <div>
          <p className="eyebrow">Control Center</p>
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Live snapshot of teacher onboarding, readiness, and approvals.</p>
        </div>
        <div className="hero-actions">
          <Link className="ghost-btn" to="/admin/teachers">View teachers</Link>
          <button type="button" className="primary-btn" onClick={() => window.location.reload()}>Refresh</button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Teachers</span>
          <span className="metric-value">{metrics.total}</span>
          <span className="metric-sub">Across {metrics.schoolCount} schools</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Pending approvals</span>
          <span className="metric-value warn">{metrics.pending}</span>
          <span className="metric-sub">Awaiting admin action</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Approved / Active</span>
          <span className="metric-value success">{metrics.approved} / {metrics.active}</span>
          <span className="metric-sub">Current status mix</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Avg readiness</span>
          <span className="metric-value accent">{metrics.readinessAvg}%</span>
          <span className="metric-sub">Based on available scores</span>
        </div>
      </div>

      <div className="panels-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Readiness distribution</h3>
            <span className="pill">Live</span>
          </div>
          <div className="chart-wrap">
            <Bar data={readinessData} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Approval pipeline</h3>
            <span className="pill pill-soft">Status</span>
          </div>
          <div className="chart-wrap doughnut-wrap">
            <Doughnut data={approvalData} options={{ plugins: { legend: { position: "bottom" } } }} />
          </div>
        </div>
      </div>

      <div className="panels-grid tight">
        <div className="panel positions-panel">
          <div className="panel-head">
            <h3>Position distribution (T1-MT5)</h3>
            <span className="pill pill-soft">All</span>
          </div>
          {!positionData.length && <p className="muted">No position data yet.</p>}
          <div className="list-scroll">
            <ul className="list positions-list">
              {positionData.map((item) => (
                <li key={item.code} className="list-row">
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>School distribution</h3>
            <span className="pill pill-soft">All</span>
          </div>
          {!metrics.schoolList.length && <p className="muted">No school data yet.</p>}
          <ul className="list">
            {metrics.schoolList.map((item) => (
              <li key={item.school} className="list-row">
                <span>{item.school}</span>
                <strong>{item.count}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Recent teachers</h3>
          </div>
          {!recent.length && <p className="muted">No teachers yet.</p>}
          <ul className="list">
            {recent.map((t) => (
              <li key={t.id} className="list-row">
                <div className="avatar-small">{getDisplayName(t).slice(0, 2).toUpperCase()}</div>
                <div className="list-col">
                  <span className="list-title">{getDisplayName(t)}</span>
                  <span className="list-sub">{getPositionLabel(t.positionCode) || "Unspecified"} • {t.school || "--"}</span>
                </div>
                <span className="pill pill-soft">{safeScore(t.readiness ?? t.readiness_score ?? t.readinessScore)}%</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {loading && <p className="loading-text">Loading dashboard...</p>}
    </div>
  );
}
