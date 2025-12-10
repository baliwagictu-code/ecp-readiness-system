// src/views/assessor/AssessorDashboard.jsx
import "./AssessorDashboard.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAssignmentsForAssessor } from "../../services/documentAssignmentsApi";

function formatDateTime(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "--";
  return parsed.toLocaleString();
}

export default function AssessorDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadAssignments() {
      try {
        setLoading(true);
        setError(null);
        const response = await listAssignmentsForAssessor();
        if (!active) return;
        const records = Array.isArray(response.data) ? response.data : [];
        setAssignments(records);
      } catch (err) {
        console.error("assessor dashboard load", err);
        if (active) {
          setError("Unable to load assignments right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAssignments();

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = assignments.length;
    const recentCutoff = new Date();
    recentCutoff.setDate(recentCutoff.getDate() - 14);
    const recent = assignments.filter((item) => {
      const assignedAt = new Date(item.createdAt);
      return !Number.isNaN(assignedAt.getTime()) && assignedAt >= recentCutoff;
    }).length;
    const reassigned = assignments.filter((item) => {
      const createdAt = new Date(item.createdAt);
      const updatedAt = new Date(item.updatedAt);
      if (Number.isNaN(createdAt.getTime()) || Number.isNaN(updatedAt.getTime())) return false;
      return updatedAt.getTime() - createdAt.getTime() > 60 * 60 * 1000; // changed after creation
    }).length;
    return {
      total,
      recent,
      reassigned
    };
  }, [assignments]);

  const summaryRows = assignments.slice(0, 5);

  return (
    <div className="assessor-dashboard">
      <h1>Assessor Dashboard</h1>
      <p className="subtitle">Monitor your assigned teachers and quick links to review their submissions.</p>

      <div className="cards-grid">
        <div className="card">
          <h3>Total Assignments</h3>
          <p className="big">{loading ? "--" : stats.total}</p>
        </div>

        <div className="card">
          <h3>Assigned (14 days)</h3>
          <p className="big">{loading ? "--" : stats.recent}</p>
        </div>

        <div className="card">
          <h3>Reassignments</h3>
          <p className="big">{loading ? "--" : stats.reassigned}</p>
        </div>
      </div>

      <div className="dashboard-section">
        <div className="section-header">
          <h2>Recent Assignments</h2>
          <Link to="/assessor/teachers" className="btn-link">View all</Link>
        </div>

        {error && <p className="error-text">{error}</p>}

        {!error && !loading && summaryRows.length === 0 && (
          <p className="empty-message">No teachers assigned yet.</p>
        )}

        {!error && loading && <p className="empty-message">Loading assignments…</p>}

        {!error && !loading && summaryRows.length > 0 && (
          <div className="assigned-list">
            {summaryRows.map((record) => {
              const teacherEmail = record.teacher?.email || `Teacher #${record.teacherId}`;
              const assignedBy = record.assignedByUser?.email || "Admin";
              return (
                <div className="teacher-row" key={record.id}>
                  <div>
                    <strong>{teacherEmail}</strong>
                    <div className="small">Assigned by {assignedBy}</div>
                  </div>
                  <div className="right">
                    <div className="meta">Assigned: {formatDateTime(record.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
