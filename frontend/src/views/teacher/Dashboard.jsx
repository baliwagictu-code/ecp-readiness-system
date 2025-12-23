import "./Dashboard.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";
import { POSITION_TITLE_OPTIONS, getPositionLabel } from "../../constants/positionTitles";
import { getReadiness } from "../../services/readinessApi";
import { getAuthEmail } from "../../services/authStorage";

const ipcrfData = [
  { year: "2021", rating: 4.1 },
  { year: "2022", rating: 4.3 },
  { year: "2023", rating: 4.2 },
  { year: "2024", rating: 4.4 }
];

const quickActions = [
  { label: "Check readiness", to: "/readiness" },
  { label: "Upload IPCRF", to: "/ipcrf" },
  { label: "Add achievement", to: "/achievements/add" }
];

function percent(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "0";
  return Math.max(0, Math.min(100, numeric)).toFixed(0);
}

function humanizeMissing(text) {
  if (!text) return "Complete the missing requirement.";
  return text.replace(/gate/gi, "requirement");
}

export default function Dashboard() {
  const userEmail = getAuthEmail() || "Teacher";
  const savedTarget = useMemo(
    () => sessionStorage.getItem("readinessTargetPosition") || POSITION_TITLE_OPTIONS[0]?.value || "",
    []
  );
  const [targetPosition] = useState(savedTarget);
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!targetPosition) return;
      setLoading(true);
      try {
        const response = await getReadiness({ targetPositionCode: targetPosition });
        if (cancelled) return;
        setReadiness(response?.data || null);
      } catch (err) {
        if (cancelled) return;
        setReadiness(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [targetPosition]);

  const readinessScore = readiness?.readiness_score != null ? Number(readiness.readiness_score) : 0;
  const readinessPercent = Math.max(0, Math.min(100, readinessScore));
  const missingItems = Array.isArray(readiness?.missing) ? readiness.missing.slice(0, 4) : [];
  const targetLabel = readiness?.target_position?.label || getPositionLabel(targetPosition) || "Target position";
  const qualificationStatus = (readiness?.qualification_status || "NOT_READY").replace(/_/g, " ");

  const readinessStatus = readinessPercent >= 85 ? "Ready" : readinessPercent >= 60 ? "On track" : "Keep going";

  const activityFeed = [
    { label: "Uploaded IPCRF", detail: "Awaiting validation", date: "Today" },
    { label: "Training hours updated", detail: "12 new hours added", date: "Yesterday" },
    { label: "Achievement saved", detail: "Literacy webinar", date: "Dec 12" },
    { label: "Education record", detail: "Master’s transcript uploaded", date: "Dec 10" }
  ];

  return (
    <div className="t-dashboard-shell">
      <div className="t-hero">
        <div>
          <p className="eyebrow">Your growth hub</p>
          <h1>Hi {userEmail.split("@")[0] || "teacher"}, here’s your snapshot</h1>
          <p className="hero-sub">Track readiness, keep requirements moving, and stay promotion-ready.</p>
          <div className="hero-chips">
            <span className="chip">Target: {targetLabel}</span>
            <span className="chip">Status: {qualificationStatus}</span>
            <span className="chip highlight">Readiness: {percent(readinessPercent)}%</span>
          </div>
        </div>
        <div className="hero-badge">
          <span className="badge-label">Readiness</span>
          <strong>{percent(readinessPercent)}%</strong>
          <span className="badge-sub">{readinessStatus}</span>
          <Link to="/readiness" className="hero-link">See details →</Link>
        </div>
      </div>

      <div className="quick-actions">
        {quickActions.map((action) => (
          <Link key={action.to} to={action.to} className="quick-card">
            <span>{action.label}</span>
            <span className="arrow">→</span>
          </Link>
        ))}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Readiness score</span>
          <span className="stat-value accent">{percent(readinessPercent)}%</span>
          <span className="stat-sub">Auto-updates from your records</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Requirements left</span>
          <span className="stat-value warn">{missingItems.length}</span>
          <span className="stat-sub">Finish these to compute fully</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Target position</span>
          <span className="stat-value">{targetLabel}</span>
          <span className="stat-sub">Change target in Readiness Check</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">IPCRF trend</span>
          <span className="stat-value success">Stable</span>
          <span className="stat-sub">Keep ratings at 4.0+</span>
        </div>
      </div>

      <div className="panels-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Promotion readiness</h3>
            <span className="pill">Live</span>
          </div>
          <div className="progress">
            <div className="progress-fill" style={{ width: `${percent(readinessPercent)}%` }} />
            <div className="progress-text">{percent(readinessPercent)}% ready for {targetLabel}</div>
          </div>
          <Link to="/readiness" className="panel-link">Open readiness checker</Link>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Next steps</h3>
            <span className="pill pill-soft">Action</span>
          </div>
          {loading && <p className="muted">Loading...</p>}
          {!loading && missingItems.length === 0 && <p className="muted">No pending requirements. Great job!</p>}
          <ul className="list">
            {missingItems.map((item, idx) => (
              <li key={idx} className="list-row">
                <div className="dot" />
                <span className="list-title">{humanizeMissing(item)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel wide">
          <div className="panel-head">
            <h3>IPCRF trend</h3>
            <span className="pill pill-soft">Performance</span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={ipcrfData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis domain={[3.5, 5]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="rating" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Recent activity</h3>
            <span className="pill pill-soft">Updates</span>
          </div>
          <ul className="list">
            {activityFeed.map((item, idx) => (
              <li key={idx} className="list-row">
                <div className="avatar-small">{item.label.slice(0, 1)}</div>
                <div className="list-col">
                  <span className="list-title">{item.label}</span>
                  <span className="list-sub">{item.detail}</span>
                </div>
                <span className="list-sub">{item.date}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
