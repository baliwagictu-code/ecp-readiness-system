import "./TeacherIER.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { getMyIER } from "../../services/ierApi";
import { listMyDocumentActionLogs } from "../../services/documentAssignmentsApi";

const REMARK_STATUS_LABELS = {
  pending: "Pending review",
  qualified: "Qualified",
  disqualified: "Disqualified"
};

function formatDate(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString();
}

function formatEducation(record) {
  if (!record) return null;
  const segments = [record.level, record.degreeTitle].filter(Boolean);
  const school = record.school ? ` @ ${record.school}` : "";
  const year = record.yearGraduated ? ` (${record.yearGraduated})` : "";
  const label = segments.join(" — ");
  return `${label}${school}${year}`.trim();
}

function formatTraining(record) {
  if (!record) return null;
  const hours = record.hours != null ? ` • ${record.hours} hr${Number(record.hours) === 1 ? "" : "s"}` : "";
  return `${record.title || "Training"}${record.provider ? ` • ${record.provider}` : ""}${hours}`.trim();
}

function formatExperience(record) {
  if (!record) return null;
  const role = record.positionTitle || record.experienceType || "Experience";
  const employer = record.employerName ? ` @ ${record.employerName}` : "";
  const start = record.startDate ? new Date(record.startDate) : null;
  const end = record.endDate ? new Date(record.endDate) : null;
  const startLabel = start && !Number.isNaN(start.getTime()) ? start.getFullYear() : null;
  const endLabel = record.isCurrent ? "Present" : end && !Number.isNaN(end.getTime()) ? end.getFullYear() : null;
  const range = startLabel ? ` • ${startLabel}${endLabel ? `-${endLabel}` : ""}` : "";
  return `${role}${employer}${range}`.trim();
}

function formatEligibility(record) {
  if (!record) return null;
  const examDate = record.examinationDate ? new Date(record.examinationDate) : null;
  const examYear = examDate && !Number.isNaN(examDate.getTime()) ? examDate.getFullYear() : null;
  const rating = record.rating != null ? ` • Rating ${record.rating}` : "";
  return `${record.eligibilityType || "Eligibility"}${examYear ? ` (${examYear})` : ""}${rating}`.trim();
}

function formatAction(action) {
  if (!action) return "Action";
  const lookup = {
    created: "Entry created",
    application_accepted: "Application accepted",
    application_rejected: "Application rejected",
    marked_pending: "Marked as pending",
    marked_qualified: "Marked as qualified",
    marked_disqualified: "Marked as disqualified",
    deleted: "Entry removed"
  };

  if (lookup[action]) {
    return lookup[action];
  }

  return action
    .split("_")
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export default function TeacherIER() {
  const [entry, setEntry] = useState(null);
  const [loadingEntry, setLoadingEntry] = useState(true);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    async function loadEntry() {
      try {
        setLoadingEntry(true);
        const response = await getMyIER();
        setEntry(response?.data || null);
      } catch (error) {
        console.error("teacher ier load", error);
        toast.error("Failed to load your IER entry");
      } finally {
        setLoadingEntry(false);
      }
    }

    loadEntry();
  }, []);

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoadingLogs(true);
        const response = await listMyDocumentActionLogs({ section: "ier" });
        const fetched = Array.isArray(response?.data) ? response.data : [];
        setLogs(fetched);
      } catch (error) {
        console.error("teacher ier logs", error);
        toast.error("Failed to load your IER audit log");
      } finally {
        setLoadingLogs(false);
      }
    }

    loadLogs();
  }, []);

  const remarkLabel = useMemo(() => {
    if (!entry) return null;
    return REMARK_STATUS_LABELS[entry.remarkStatus] || "Pending review";
  }, [entry]);

  const metrics = useMemo(() => {
    if (!entry) return [];
    const trainingHours = entry.trainingHoursTotal != null ? Number(entry.trainingHoursTotal) : null;
    const experienceYears = entry.experienceYearsTotal != null ? Number(entry.experienceYearsTotal) : null;
    return [
      {
        key: "training",
        label: "Training Hours",
        value: trainingHours != null && Number.isFinite(trainingHours) ? `${trainingHours} hr${trainingHours === 1 ? "" : "s"}` : "--"
      },
      {
        key: "experience",
        label: "Experience",
        value:
          experienceYears != null && Number.isFinite(experienceYears)
            ? `${experienceYears.toFixed(2)} years`
            : "--"
      },
      {
        key: "performance",
        label: "Performance",
        value: entry.performanceStatus || "Not evaluated"
      }
    ];
  }, [entry]);

  const selectedRecords = useMemo(() => {
    if (!entry) return [];
    return [
      { key: "education", label: "Education", value: formatEducation(entry.selectedEducation) },
      { key: "training", label: "Training", value: formatTraining(entry.selectedTraining) },
      { key: "experience", label: "Experience", value: formatExperience(entry.selectedExperience) },
      { key: "eligibility", label: "Eligibility", value: formatEligibility(entry.selectedEligibility) }
    ].filter((item) => Boolean(item.value));
  }, [entry]);

  return (
    <div className="teacher-ier-page">
      <header className="ier-header">
        <div>
          <h1>Initial Evaluation Result</h1>
          <p>View your readiness summary and audit history for transparency.</p>
        </div>
        {entry && (
          <span className={`remark-pill status-${entry.remarkStatus || "pending"}`}>
            {remarkLabel}
          </span>
        )}
      </header>

      {loadingEntry && <p className="ier-status">Loading your IER…</p>}

      {!loadingEntry && !entry && (
        <div className="ier-empty">
          <h2>No IER record yet</h2>
          <p>
            You are not yet listed in the Initial Evaluation Result. Once your application is evaluated,
            your readiness summary and history will appear here.
          </p>
        </div>
      )}

      {!loadingEntry && entry && (
        <>
          <section className="ier-card">
            <div className="ier-info-grid">
              <div>
                <span className="info-label">Application Code</span>
                <span className="info-value">{entry.applicationCode || "--"}</span>
              </div>
              <div>
                <span className="info-label">Application Year</span>
                <span className="info-value">{entry.applicationYear || "--"}</span>
              </div>
              <div>
                <span className="info-label">Target Position</span>
                <span className="info-value">
                  {entry.targetPosition || "--"}
                  {entry.targetPositionCode ? ` (${entry.targetPositionCode})` : ""}
                </span>
              </div>
              <div>
                <span className="info-label">Grade Level</span>
                <span className="info-value">
                  {entry.gradeLevel || "--"}
                  {entry.gradeLevelCode ? ` (${entry.gradeLevelCode})` : ""}
                </span>
              </div>
              <div>
                <span className="info-label">Sequence Number</span>
                <span className="info-value">{entry.sequenceNumber != null ? entry.sequenceNumber : "--"}</span>
              </div>
              <div>
                <span className="info-label">Last Updated</span>
                <span className="info-value">{formatDateTime(entry.remarkedAt || entry.updatedAt || entry.createdAt)}</span>
              </div>
            </div>

            {entry.remarkNote && (
              <div className="remark-note">
                <span className="info-label">Reviewer Remarks</span>
                <p>{entry.remarkNote}</p>
              </div>
            )}
          </section>

          <section className="ier-card">
            <h2 className="section-heading">Readiness Metrics</h2>
            <div className="ier-metrics-grid">
              {metrics.map((metric) => (
                <div key={metric.key} className="metric-card">
                  <span className="metric-label">{metric.label}</span>
                  <span className="metric-value">{metric.value}</span>
                </div>
              ))}
            </div>
          </section>

          {selectedRecords.length > 0 && (
            <section className="ier-card">
              <h2 className="section-heading">Selected Records</h2>
              <div className="ier-records-grid">
                {selectedRecords.map((record) => (
                  <div key={record.key} className="record-item">
                    <span className="record-label">{record.label}</span>
                    <span className="record-value">{record.value}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="ier-card">
        <div className="logs-header">
          <h2 className="section-heading">Audit Log</h2>
          {!loadingLogs && logs.length > 0 && (
            <span className="logs-count">{logs.length} entr{logs.length === 1 ? "y" : "ies"}</span>
          )}
        </div>

        {loadingLogs && <p className="ier-status">Loading activity…</p>}
        {!loadingLogs && logs.length === 0 && <p className="ier-status">No activity recorded yet.</p>}

        {!loadingLogs && logs.length > 0 && (
          <ul className="ier-log-list">
            {logs.map((log) => (
              <li key={log.id || `${log.createdAt}-${log.action}`} className="log-item">
                <div className="log-meta">
                  <span className="log-action">{formatAction(log.action)}</span>
                  <span className="log-time">{formatDateTime(log.createdAt)}</span>
                </div>
                <div className="log-details">
                  <span className="log-actor">{log.actor?.email || "System"}</span>
                  {log.details && <p>{log.details}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
