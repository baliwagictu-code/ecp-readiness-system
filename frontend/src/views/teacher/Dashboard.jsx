import "./Dashboard.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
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
import { fetchOwnReadiness } from "../../services/readinessApi";

const COLORS = ["#1E4C8A", "#2F74C0", "#4D9DE0", "#76B1E5"];

function AchievementDonut({ data }) {
  const safeData = data?.length
    ? data
    : [
        {
          name: "No submissions",
          value: 1
        }
      ];

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={safeData}
          cx="50%"
          cy="50%"
          innerRadius={45}
          outerRadius={70}
          dataKey="value"
        >
          {safeData.map((entry, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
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
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadReadiness() {
      setLoading(true);
      try {
        const { data } = await fetchOwnReadiness();
        if (isMounted) {
          setSummary(data);
          setError(null);
        }
      } catch (err) {
        const message = err?.response?.data?.message || "Failed to load readiness overview";
        if (isMounted) {
          setError(message);
        }
        toast.error(message);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadReadiness();

    return () => {
      isMounted = false;
    };
  }, []);

  const achievementsMetric = summary?.metrics?.achievements;
  const documentsMetric = summary?.metrics?.documents;
  const credentialsMetric = summary?.metrics?.credentials;
  const ipcrfMetric = summary?.metrics?.ipcrf;
  const readinessScore = summary?.readinessScore ?? 0;
  const targetPosition = summary?.targetPosition || "Master Teacher I";

  const achievementsGap = achievementsMetric?.required
    ? Math.max(achievementsMetric.required - achievementsMetric.approved, 0)
    : 0;
  const documentsGap = documentsMetric?.required
    ? Math.max(documentsMetric.required - documentsMetric.approved, 0)
    : 0;

  const readinessClass = readinessScore >= 75 ? "status-good" : readinessScore >= 50 ? "status-warn" : "status-poor";
  const readinessBarWidth = `${Math.min(Math.max(readinessScore, 0), 100)}%`;

  const achievementDonutData = useMemo(() => {
    if (!achievementsMetric) {
      return [];
    }

    const breakdown = [
      { name: "Approved", value: achievementsMetric.approved || 0 },
      { name: "Pending", value: achievementsMetric.pending || 0 },
      { name: "Returned", value: achievementsMetric.returned || 0 },
      { name: "Rejected", value: achievementsMetric.rejected || 0 }
    ].filter((item) => item.value > 0);

    return breakdown.length ? breakdown : [{ name: "No submissions", value: 1 }];
  }, [achievementsMetric]);

  const readinessNeeds = useMemo(() => {
    const needs = [];
    const credentialGaps = credentialsMetric?.categories?.filter((item) => !item.met) || [];
    if (achievementsGap > 0) {
      needs.push(`Add ${achievementsGap} more approved achievement${achievementsGap === 1 ? "" : "s"}.`);
    }
    if (documentsGap > 0) {
      needs.push(`Secure approval for ${documentsGap} document${documentsGap === 1 ? "" : "s"}.`);
    }
    credentialGaps.forEach((item) => {
      needs.push(`${item.label} still pending approval.`);
    });
    if (ipcrfMetric && !ipcrfMetric.meetsRequirement) {
      needs.push(`Ensure an approved IPCRF rating of ${ipcrfMetric.requiredRating.toFixed(2)} or higher.`);
    }
    return needs;
  }, [achievementsGap, documentsGap, credentialsMetric, ipcrfMetric]);

  const missingDocuments = summary?.missingDocuments || [];
  const pendingDocuments = summary?.pendingDocuments || [];
  const needsAttentionDocuments = summary?.needsAttentionDocuments || [];

  const pendingAchievementsMessage = useMemo(() => {
    if (!achievementsMetric) return null;
    if (achievementsMetric.pending > 0) {
      return `${achievementsMetric.pending} achievement${achievementsMetric.pending === 1 ? "" : "s"} awaiting review.`;
    }
    if (achievementsMetric.approved === 0) {
      return "No approved achievements yet.";
    }
    return "Achievements up to date.";
  }, [achievementsMetric]);

  return (
    <div className="dashboard-container">

        <h1 className="dashboard-title">Welcome, {userEmail}</h1>
        <p className="dashboard-subtitle">
          Here is your current progress in the ECP Readiness System.
        </p>

        {loading && <p className="dashboard-loading">Loading readiness insights…</p>}
        {error && !loading && <p className="dashboard-error">{error}</p>}

        {/* TOP GRID: CARDS */}
        <div className="dashboard-grid">

          <div className="card">
            <h3 className="card-title">Achievements</h3>
            <p className="card-value">{achievementsMetric ? `${achievementsMetric.approved}/${achievementsMetric.required}` : "--"}</p>
            {pendingAchievementsMessage && <span className="card-hint">{pendingAchievementsMessage}</span>}
            <Link to="/achievements" className="card-btn">Manage Achievements</Link>
          </div>

          <div className="card">
            <h3 className="card-title">Documents</h3>
            <p className="card-value">{documentsMetric ? `${documentsMetric.approved}/${documentsMetric.required || 0}` : "--"}</p>
            <span className="card-hint">
              {documentsMetric
                ? `${documentsMetric.missing} missing • ${documentsMetric.pending} pending`
                : "Update required documents"}
            </span>
            <Link to="/documents" className="card-btn">Review Documents</Link>
          </div>

          <div className="card">
            <h3 className="card-title">IPCRF Rating</h3>
            <p className="card-value">{ipcrfMetric?.rating ? ipcrfMetric.rating.toFixed(2) : "--"}</p>
            <span className="card-hint">
              {ipcrfMetric?.status ? `Status: ${ipcrfMetric.status}` : "Awaiting submission"}
            </span>
            <Link to="/ipcrf" className="card-btn">Upload / View</Link>
          </div>

          <div className="card">
            <h3 className="card-title">Readiness</h3>
            <p className={`card-value ${readinessClass}`}>{`${Math.round(readinessScore)}%`}</p>
            <span className="card-hint">Target: {targetPosition}</span>
            <Link to="/readiness" className="card-btn">Analyze</Link>
          </div>

        </div>

        <div className="action-grid">
          <div className="action-card">
            <h3>Missing Documents</h3>
            {loading ? (
              <p className="action-empty">Checking…</p>
            ) : missingDocuments.length ? (
              <ul className="action-list">
                {missingDocuments.map((item) => (
                  <li key={`missing-${item.docType}`}>{item.label}</li>
                ))}
              </ul>
            ) : (
              <p className="action-ok">All required documents submitted.</p>
            )}
          </div>

          <div className="action-card">
            <h3>Awaiting Approval</h3>
            {loading ? (
              <p className="action-empty">Loading…</p>
            ) : pendingDocuments.length ? (
              <ul className="action-list">
                {pendingDocuments.map((item) => (
                  <li key={`pending-${item.id || item.docType}`}>
                    {item.label}
                    <span className={`action-badge action-badge--${item.status}`}>{item.statusLabel}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="action-ok">No submissions waiting for review.</p>
            )}
          </div>

          <div className="action-card">
            <h3>Needs Updates</h3>
            {loading ? (
              <p className="action-empty">Loading…</p>
            ) : needsAttentionDocuments.length ? (
              <ul className="action-list">
                {needsAttentionDocuments.map((item) => (
                  <li key={`needs-${item.id || item.docType}`}>
                    {item.label}
                    <span className={`action-badge action-badge--${item.status}`}>{item.statusLabel}</span>
                    {item.feedback && <span className="action-note">{item.feedback}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="action-ok">Nothing needs attention right now.</p>
            )}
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
              <div className="progress-fill" style={{ width: readinessBarWidth }}>{`${Math.round(readinessScore)}%`}</div>
            </div>
          </div>

          {/* Achievement Donut Chart */}
          <div className="chart-card">
            <h3 className="chart-title">Achievements by Status</h3>
            <AchievementDonut data={achievementDonutData} />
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
            <p>
              You are currently <strong>{Math.round(readinessScore)}% ready</strong>
              {targetPosition ? ` for ${targetPosition}.` : "."}
            </p>
            <p>Needed to qualify:</p>

            {readinessNeeds.length ? (
              <ul className="needed-list">
                {readinessNeeds.map((item, index) => (
                  <li key={`need-${index}`}>✔ {item}</li>
                ))}
              </ul>
            ) : (
              <p className="action-ok">All key requirements are satisfied.</p>
            )}
          </div>

          <Link to="/readiness" className="section-btn">View Full Analysis</Link>
        </div>

    </div>
  );
}
