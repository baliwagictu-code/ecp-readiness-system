import "./Announcements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  listAnnouncementsForTeacher,
  applyToAnnouncement,
  API_ROOT
} from "../../services/announcementsApi";
import { getGradeLevelLabel } from "../../constants/gradeLevels";
import { getPositionLabel } from "../../constants/positionTitles";

const STATUS_FILTERS = [
  { value: "active", label: "Active" },
  { value: "applied", label: "Applied" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" }
];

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

function computeDeadlineHint(deadline) {
  if (!deadline) {
    return { label: "No deadline provided", tone: "neutral" };
  }

  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) {
    return { label: "Invalid deadline", tone: "neutral" };
  }

  const now = new Date();
  const diffMs = parsed.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `Closed ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? "" : "s"} ago`, tone: "expired" };
  }

  if (diffDays === 0) {
    return { label: "Deadline today", tone: "urgent" };
  }

  if (diffDays <= 7) {
    return { label: `${diffDays} day${diffDays === 1 ? "" : "s"} left`, tone: "soon" };
  }

  return { label: `${diffDays} days left`, tone: "normal" };
}

function statusBadgeClass(status) {
  if (!status) return "status-badge";
  return `status-badge status-${status}`;
}

function applicationBadgeClass(status) {
  if (!status) return "application-badge";
  return `application-badge application-${status}`;
}

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "active" });
  const [loading, setLoading] = useState(false);
  const [applyingId, setApplyingId] = useState(null);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    loadAnnouncements();
  }, []);

  async function loadAnnouncements() {
    try {
      setLoading(true);
      const response = await listAnnouncementsForTeacher();
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("load announcements", error);
      toast.error("Failed to load announcements");
    } finally {
      setLoading(false);
    }
  }

  const filteredAnnouncements = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return announcements.filter((announcement) => {
      if (filters.status === "active" && announcement.status !== "open") {
        return false;
      }

      if (filters.status === "applied" && !announcement.viewerApplication) {
        return false;
      }

      if (filters.status === "closed" && announcement.status !== "closed") {
        return false;
      }

      if (filters.status === "archived" && announcement.status !== "archived") {
        return false;
      }

      if (query) {
        const haystack = [
          announcement.title,
          announcement.school,
          announcement.description,
          announcement.positionLabel,
          announcement.positionCode,
          announcement.gradeLevelCode,
          getGradeLevelLabel(announcement.gradeLevelCode)
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [announcements, filters]);

  function updateFilter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  async function handleApply(announcement) {
    if (!announcement || announcement.status !== "open" || announcement.viewerApplication) {
      return;
    }

    const confirmed = window.confirm("Submit your application for this announcement?");
    if (!confirmed) {
      return;
    }

    try {
      setApplyingId(announcement.id);
      await applyToAnnouncement(announcement.id);
      toast.success("Application submitted");
      await loadAnnouncements();
    } catch (error) {
      console.error("apply announcement", error);
      const message = error?.response?.data?.message || "Failed to submit application";
      toast.error(message);
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <div className="teacher-announcements-page">
      <header className="page-header">
        <div>
          <h1>Announcements</h1>
          <p>Review open opportunities and submit your application.</p>
        </div>
      </header>

      <div className="announcements-controls">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by school, position, or description"
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status}
          onChange={(event) => updateFilter("status", event.target.value)}
        >
          {STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      {loading && <p className="empty-state">Loading announcements…</p>}
      {!loading && filteredAnnouncements.length === 0 && (
        <p className="empty-state">No announcements match the selected filters.</p>
      )}

      <div className="teacher-announcements-list">
        {filteredAnnouncements.map((announcement) => {
          const position = getPositionLabel(announcement.positionCode) || announcement.positionLabel || announcement.positionCode;
          const level = getGradeLevelLabel(announcement.gradeLevelCode) || announcement.gradeLevelCode || "--";
          const attachmentUrl = announcement.attachmentPath ? `${API_ROOT}/uploads/${announcement.attachmentPath}` : null;
          const deadlineInfo = computeDeadlineHint(announcement.deadline);
          const applied = Boolean(announcement.viewerApplication);
          const readyToApply = announcement.status === "open" && !applied;
          const application = announcement.viewerApplication;
          const buttonLabel = (() => {
            if (applyingId === announcement.id) {
              return "Submitting…";
            }
            if (applied) {
              const statusUpper = application?.status ? application.status.toUpperCase() : "APPLIED";
              return statusUpper;
            }
            return "Apply";
          })();

          return (
            <article
              key={announcement.id}
              className={`teacher-announcement-card status-${announcement.status} ${applied ? "has-application" : ""}`}
            >
              <header className="card-header">
                <div>
                  <h2>{announcement.title || position || "Announcement"}</h2>
                  <p className="card-meta">
                    Position: <strong>{position || "--"}</strong> • Level: <strong>{level}</strong> • School: <strong>{announcement.school || "--"}</strong>
                  </p>
                </div>
                <span className={statusBadgeClass(announcement.status)}>{announcement.status?.toUpperCase()}</span>
              </header>

              {announcement.description && <p className="card-description">{announcement.description}</p>}

              <div className="card-details">
                <div>
                  <span className="detail-label">Deadline</span>
                  <span className="detail-value">{formatDate(announcement.deadline)}</span>
                  <span className={`deadline-hint hint-${deadlineInfo.tone}`}>{deadlineInfo.label}</span>
                </div>
                <div>
                  <span className="detail-label">Vacancies</span>
                  <span className="detail-value">{announcement.vacancies != null ? announcement.vacancies : "--"}</span>
                </div>
                <div>
                  <span className="detail-label">Applications</span>
                  <span className="detail-value">{announcement.applicationCount || 0}</span>
                </div>
              </div>

              <div className="card-actions">
                <button
                  type="button"
                  className="primary-btn"
                  disabled={!readyToApply || applyingId === announcement.id}
                  onClick={() => handleApply(announcement)}
                >
                  {buttonLabel}
                </button>

                {attachmentUrl ? (
                  <EvidenceLinkButton
                    href={attachmentUrl}
                    onOpen={evidence.openEvidence}
                    label="View Attachment"
                    className="outline-btn"
                  />
                ) : (
                  <span className="attachment-placeholder">No attachment</span>
                )}
              </div>

              <footer className="card-footer">
                <div>
                  <span className="detail-label">Posted</span>
                  <span className="detail-value">{formatDate(announcement.createdAt)}</span>
                </div>
                <div>
                  <span className="detail-label">Updated</span>
                  <span className="detail-value">{formatDate(announcement.updatedAt)}</span>
                </div>
              </footer>

              {application && (
                <div className="application-panel">
                  <div className="panel-header">
                    <span className="panel-title">Your application</span>
                    <span className={applicationBadgeClass(application.status)}>{application.status?.toUpperCase()}</span>
                  </div>
                  <dl>
                    <div>
                      <dt>Application code</dt>
                      <dd>{application.applicationCode || "--"}</dd>
                    </div>
                    <div>
                      <dt>Submitted</dt>
                      <dd>{formatDateTime(application.submittedAt)}</dd>
                    </div>
                    {application.processedAt && (
                      <div>
                        <dt>Processed</dt>
                        <dd>{formatDateTime(application.processedAt)}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {evidence.modal}
    </div>
  );
}
