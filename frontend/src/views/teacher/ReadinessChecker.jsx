import "./ReadinessChecker.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { ResponsiveContainer, RadialBarChart, RadialBar } from "recharts";
import { fetchOwnReadiness } from "../../services/readinessApi";

const RADIAL_COLOR = "#1e4c8a";

export default function ReadinessChecker() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSummary() {
      setLoading(true);
      try {
        const { data } = await fetchOwnReadiness();
        if (isMounted) {
          setSummary(data);
          setError(null);
        }
      } catch (err) {
        const message = err?.response?.data?.message || "Failed to load readiness summary";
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

    loadSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  const readinessScore = summary?.readinessScore ?? 0;
  const requirements = useMemo(() => summary?.requirements || [], [summary]);
  const credentialDetails = useMemo(() => summary?.metrics?.credentials?.categories || [], [summary]);
  const missingDocuments = useMemo(() => summary?.missingDocuments || [], [summary]);
  const pendingDocuments = useMemo(() => summary?.pendingDocuments || [], [summary]);
  const needsAttentionDocuments = useMemo(() => summary?.needsAttentionDocuments || [], [summary]);
  const targetPosition = summary?.targetPosition || "Master Teacher I";

  const chartData = useMemo(
    () => [
      {
        name: "Readiness",
        value: readinessScore,
        fill: RADIAL_COLOR
      }
    ],
    [readinessScore]
  );

  const actionItems = useMemo(() => {
    const messages = [];

    requirements.forEach((req) => {
      if (req.meetsRequirement) return;
      const remaining = req.required && req.value != null ? Math.max(req.required - req.value, 0) : null;
      switch (req.key) {
        case "achievements":
          if (remaining != null && remaining > 0) {
            messages.push(`Add ${remaining} more approved achievement${remaining === 1 ? "" : "s"}.`);
          }
          break;
        case "documents":
          if (remaining != null && remaining > 0) {
            messages.push(`Get ${remaining} document${remaining === 1 ? "" : "s"} approved.`);
          }
          break;
        case "ipcrf":
          messages.push(`Submit an approved IPCRF rating of ${Number(req.required || 0).toFixed(2)} or higher.`);
          break;
        case "credentials":
          credentialDetails.filter((item) => !item.met).forEach((item) => {
            messages.push(`${item.label} still awaiting approval.`);
          });
          break;
        default:
          break;
      }
    });

    missingDocuments.forEach((doc) => {
      messages.push(`${doc.label} has not been submitted.`);
    });

    pendingDocuments.forEach((doc) => {
      messages.push(`${doc.label} is pending (${doc.statusLabel}).`);
    });

    needsAttentionDocuments.forEach((doc) => {
      const base = `${doc.label} was ${doc.statusLabel.toLowerCase()}.`;
      if (doc.feedback) {
        messages.push(`${base} ${doc.feedback}`.trim());
      } else {
        messages.push(base);
      }
    });

    return Array.from(new Set(messages));
  }, [credentialDetails, missingDocuments, pendingDocuments, needsAttentionDocuments, requirements]);

  function renderRequirementValue(req) {
    if (req.key === "ipcrf") {
      const rating = Number(req.value);
      const required = Number(req.required);
      const ratingLabel = Number.isFinite(rating) ? rating.toFixed(2) : "--";
      const requiredLabel = Number.isFinite(required) ? required.toFixed(2) : "--";
      return `${ratingLabel} / ${requiredLabel}`;
    }

    const value = Number.isFinite(req.value) ? req.value : req.value ?? 0;
    return `${value}${req.required ? ` / ${req.required}` : ""}`;
  }

  return (
    <div className="readiness-container">
      <h1 className="readiness-title">Promotion Readiness Check</h1>
      <p className="readiness-subtitle">Based on your achievements, IPCRF rating, credentials, and document submissions.</p>

      {loading && <p className="readiness-loading">Crunching the latest readiness data…</p>}
      {error && !loading && <p className="readiness-error">{error}</p>}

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
              <RadialBar dataKey="value" cornerRadius={10} background />
            </RadialBarChart>
          </ResponsiveContainer>

          <div className="score-text">{Math.round(readinessScore)}%</div>
        </div>

        <div className="summary-card">
          <h3>Target Position</h3>
          <p className="summary-target">{targetPosition}</p>

          <h3>Summary</h3>
          <ul className="summary-list">
            {requirements.map((req) => (
              <li key={req.key} className="summary-item">
                <span>{req.label}</span>
                <span className={`summary-badge ${req.meetsRequirement ? "summary-badge--met" : "summary-badge--pending"}`}>
                  {renderRequirementValue(req)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="section-title">Requirements Breakdown</h2>
      <div className="requirements-grid">
        {requirements.map((req) => {
          const denominator = Number(req.required) || 0;
          const numerator = Number(req.value) || 0;
          const progress = denominator ? Math.min(numerator / denominator, 1) : req.meetsRequirement ? 1 : 0;

          return (
            <div className="req-card" key={`req-${req.key}`}>
              <h4>{req.label}</h4>
              <p className="req-value">{renderRequirementValue(req)}</p>
              <div className="req-progress">
                <div className="req-progress-fill" style={{ width: `${Math.round(progress * 100)}%` }}></div>
              </div>
              <p className={`req-status ${req.meetsRequirement ? "req-status--met" : "req-status--pending"}`}>
                {req.meetsRequirement ? "Requirement met" : "Needs attention"}
              </p>
            </div>
          );
        })}
      </div>

      <h2 className="section-title">Action Checklist</h2>
      <div className="missing-card">
        {actionItems.length === 0 ? (
          <p className="empty-state">No gaps detected. Great job!</p>
        ) : (
          <ul className="checklist">
            {actionItems.map((item, index) => (
              <li key={`todo-${index}`}>✔ {item}</li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="section-title">Credentials Snapshot</h2>
      <div className="recommendation-card">
        {credentialDetails.length === 0 ? (
          <p className="empty-state">No credential submissions yet.</p>
        ) : (
          <ul className="credential-list">
            {credentialDetails.map((item) => (
              <li key={item.key}>
                <span>{item.label}</span>
                <span className={`credential-status ${item.met ? "credential-status--met" : "credential-status--pending"}`}>
                  {item.met ? "Approved" : "Pending"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
