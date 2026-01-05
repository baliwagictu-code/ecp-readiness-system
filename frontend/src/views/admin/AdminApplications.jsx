import "./AdminApplications.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  listAnnouncements,
  listApplications,
  updateApplicationStatus
} from "../../services/announcementsApi";
import { listIER } from "../../services/ierApi";

const STATUS_OPTIONS = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" }
];

function formatDate(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function levelLabel(level) {
  if (!level) return "";
  switch (level) {
    case "ES":
      return "Elementary";
    case "JHS":
      return "Junior High";
    case "SHS":
      return "Senior High";
    case "SPED":
      return "SPED";
    case "ALS":
      return "ALS";
    default:
      return level;
  }
}

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [ierEntries, setIerEntries] = useState({});
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ status: "all", announcementId: "all", search: "" });
  const [decisionModal, setDecisionModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    try {
      const response = await listAnnouncements();
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("admin announcement list", error);
      toast.error(error?.response?.data?.message || "Failed to load announcements");
    }
  }, []);

  const { status, announcementId, search } = filters;

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (status !== "all") params.status = status;
      if (announcementId !== "all") params.announcementId = announcementId;
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.search = trimmedSearch;

      const response = await listApplications(params);
      const data = Array.isArray(response.data) ? response.data : [];
      setApplications(data);

      const teacherIds = [...new Set(data.map((item) => item.teacherId))];
      if (teacherIds.length) {
        try {
          const summaryResponse = await listIER({ teacherIds: teacherIds.join(","), view: "summary" });
          const summaryData = Array.isArray(summaryResponse.data) ? summaryResponse.data : [];
          const map = summaryData.reduce((acc, entry) => {
            acc[entry.teacherId] = entry;
            return acc;
          }, {});
          setIerEntries(map);
        } catch (error) {
          console.error("ier summary load", error);
          toast.error(error?.response?.data?.message || "Failed to load IER summaries");
          setIerEntries({});
        }
      } else {
        setIerEntries({});
      }
    } catch (error) {
      console.error("admin applications list", error);
      toast.error(error?.response?.data?.message || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, [announcementId, search, status]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const grouped = useMemo(() => {
    const groups = new Map();
    applications.forEach((application) => {
      const key = application.announcementId;
      if (!groups.has(key)) {
        groups.set(key, {
          announcement: application.announcement,
          applications: []
        });
      }
      groups.get(key).applications.push(application);
    });

    return Array.from(groups.values()).sort((a, b) => {
      const deadlineA = a.announcement?.deadline ? new Date(a.announcement.deadline) : null;
      const deadlineB = b.announcement?.deadline ? new Date(b.announcement.deadline) : null;
      if (deadlineA && deadlineB) return deadlineA - deadlineB;
      if (deadlineA) return -1;
      if (deadlineB) return 1;
      return (a.announcement?.id || 0) - (b.announcement?.id || 0);
    });
  }, [applications]);

  function openDecisionModal(application, nextStatus) {
    setDecisionModal({ application, status: nextStatus, note: "" });
  }

  async function submitDecision(event) {
    event.preventDefault();
    if (!decisionModal) return;
    try {
      setSaving(true);
      await updateApplicationStatus(decisionModal.application.id, {
        status: decisionModal.status,
        note: decisionModal.note || undefined
      });
      toast.success("Application status updated");
      setDecisionModal(null);
      await loadApplications();
    } catch (error) {
      console.error("update application status", error);
      toast.error(error?.response?.data?.message || "Failed to update application status");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-applications-page">
      <header className="page-header">
        <div>
          <h1>Applications</h1>
          <p>Review teacher applications grouped by announcement. Update their statuses and track codes with ease.</p>
        </div>
      </header>

      <section className="filters-section">
        <div className="filters-grid">
          <label>
            <span>Announcement</span>
            <select
              value={filters.announcementId}
              onChange={(event) => setFilters((prev) => ({ ...prev, announcementId: event.target.value }))}
            >
              <option value="all">All announcements</option>
              {announcements.map((announcement) => (
                <option key={announcement.id} value={announcement.id}>
                  {announcement.position?.title || "Position"} • {announcement.school}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
            >
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Search</span>
            <input
              type="text"
              placeholder="Search code, teacher email, or school"
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            />
          </label>
        </div>
      </section>

      <section className="results-section">
        {loading ? (
          <p>Loading applications...</p>
        ) : !grouped.length ? (
          <p className="empty">No applications found for the selected filters.</p>
        ) : (
          grouped.map((group) => (
            <article key={group.announcement?.id || Math.random()} className="announcement-block">
              <header className="announcement-header">
                <div>
                  <h2>{group.announcement?.position?.title || "Untitled position"}</h2>
                  <p className="announcement-meta">
                    {levelLabel(group.announcement?.level)} • {group.announcement?.school}
                  </p>
                </div>
                <div className="announcement-meta">
                  <span>Deadline: {formatDate(group.announcement?.deadline)}</span>
                  <span>Vacancies: {group.announcement?.vacancies ?? "--"}</span>
                </div>
              </header>

              <div className="applications-list">
                {group.applications.map((application) => {
                  const summary = ierEntries[application.teacherId];
                  const badgeClass = `status-badge status-${(application.status || "submitted").replace(/_/g, "-")}`;

                  return (
                    <div key={application.id} className="application-card">
                      <div className="application-header">
                        <div>
                          <h3>{application.applicationCode}</h3>
                          <p className="teacher-email">{application.teacher?.email}</p>
                        </div>
                        <div className="status-actions">
                          <span className={badgeClass}>{application.status.replace(/_/g, " ")}</span>
                          <div className="action-buttons">
                            <button type="button" onClick={() => openDecisionModal(application, "under_review")}>Under review</button>
                            <button type="button" onClick={() => openDecisionModal(application, "accepted")} className="accept">Accept</button>
                            <button type="button" onClick={() => openDecisionModal(application, "rejected")} className="reject">Reject</button>
                          </div>
                        </div>
                      </div>

                      <div className="ier-summary-card">
                        <div className="ier-summary-header">
                          <div>
                            <h4>Initial Evaluation Result</h4>
                            {summary ? (
                              <p className="ier-summary-subtitle">
                                Application Code: <strong>{summary.applicationCode}</strong>
                              </p>
                            ) : (
                              <p className="ier-summary-subtitle">No IER record found for this teacher.</p>
                            )}
                          </div>
                          <div className={`ier-status-badge status-${(summary?.remarkStatus || "pending").toLowerCase()}`}>
                            {summary ? summary.remarkStatus?.toUpperCase() : "NOT LISTED"}
                          </div>
                        </div>
                        <div className="ier-summary-grid">
                          <div>
                            <span className="ier-summary-label">Grade Level</span>
                            <span className="ier-summary-value">{summary?.gradeLevel || group.announcement?.level || "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Target Position</span>
                            <span className="ier-summary-value">{summary?.targetPosition || group.announcement?.position?.title || "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Training Hours</span>
                            <span className="ier-summary-value">{summary?.trainingHoursTotal ?? "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Experience Years</span>
                            <span className="ier-summary-value">{summary?.experienceYearsTotal != null ? summary.experienceYearsTotal : "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Performance</span>
                            <span className="ier-summary-value">{summary?.performanceStatus || "Not evaluated"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))
        )}
      </section>

      {decisionModal && (
        <div className="decision-modal-backdrop">
          <div className="decision-modal">
            <h3>Update Application Status</h3>
            <p>
              Update status for <strong>{decisionModal.application.applicationCode}</strong> to <strong>{decisionModal.status.replace(/_/g, " ")}</strong>.
            </p>
            <form onSubmit={submitDecision}>
              <label>
                <span>Decision Note (optional)</span>
                <textarea
                  rows={3}
                  value={decisionModal.note}
                  onChange={(event) => setDecisionModal((prev) => ({ ...prev, note: event.target.value }))}
                />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setDecisionModal(null)} disabled={saving}>Cancel</button>
                <button type="submit" className="primary" disabled={saving}>
                  {saving ? "Saving..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
