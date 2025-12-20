import "./AdminAnnouncements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  listAnnouncementsAdmin,
  createAnnouncement,
  updateAnnouncement,
  archiveAnnouncement
} from "../../services/announcementsApi";
import { POSITION_TITLE_OPTIONS } from "../../constants/positionTitles";
import { GRADE_LEVEL_OPTIONS, getGradeLevelLabel } from "../../constants/gradeLevels";
import { API_ROOT } from "../../services/announcementsApi";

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

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" }
];

const DEFAULT_FORM = {
  title: "",
  positionCode: "",
  gradeLevelCode: "",
  school: "",
  deadline: "",
  vacancies: "",
  description: "",
  attachment: null,
  removeAttachment: false,
  status: "open"
};

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ search: "", status: "all" });
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    loadAnnouncements();
  }, []);

  async function loadAnnouncements() {
    try {
      setLoading(true);
      const response = await listAnnouncementsAdmin();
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
      if (filters.status !== "all" && announcement.status !== filters.status) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        announcement.title,
        announcement.school,
        announcement.description,
        announcement.positionLabel,
        announcement.positionCode,
        announcement.gradeLevelCode
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [announcements, filters]);

  function openModal(mode, announcement = null) {
    if (mode === "create") {
      setModal({
        mode,
        form: { ...DEFAULT_FORM }
      });
      return;
    }

    if (!announcement) return;

    setModal({
      mode,
      announcementId: announcement.id,
      hasApplications: announcement.hasApplications,
      form: {
        title: announcement.title || "",
        positionCode: announcement.positionCode || "",
        gradeLevelCode: announcement.gradeLevelCode || "",
        school: announcement.school || "",
        deadline: announcement.deadline ? announcement.deadline.substring(0, 10) : "",
        vacancies: announcement.vacancies != null ? String(announcement.vacancies) : "",
        description: announcement.description || "",
        attachment: null,
        removeAttachment: false,
        status: announcement.status
      },
      currentAttachment: announcement.attachmentPath || null
    });
  }

  function closeModal() {
    setModal(null);
    setSubmitting(false);
  }

  function updateFilter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function handleFormChange(field, value) {
    setModal((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        form: {
          ...previous.form,
          [field]: value
        }
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!modal) return;

    const {
      mode,
      announcementId,
      form,
      hasApplications
    } = modal;

    if (!form.title.trim()) {
      toast.error("Provide a title for this announcement.");
      return;
    }

    if (!form.positionCode) {
      toast.error("Select the position being offered.");
      return;
    }

    if (!form.gradeLevelCode) {
      toast.error("Select the level for this announcement.");
      return;
    }

    if (!form.school.trim()) {
      toast.error("Specify the school or office.");
      return;
    }

    if (!form.deadline) {
      toast.error("Set the application deadline.");
      return;
    }

    setSubmitting(true);

    try {
      if (mode === "create") {
        await createAnnouncement(form);
        toast.success("Announcement posted");
      } else {
        const payload = { ...form };
        if (hasApplications) {
          delete payload.positionCode;
          delete payload.gradeLevelCode;
        }
        await updateAnnouncement(announcementId, payload);
        toast.success("Announcement updated");
      }

      closeModal();
      await loadAnnouncements();
    } catch (error) {
      console.error("submit announcement", error);
      const message = error?.response?.data?.message || "Failed to save announcement";
      toast.error(message);
      setSubmitting(false);
    }
  }

  async function handleArchive(announcement) {
    if (!announcement) return;
    const confirmed = window.confirm("Archive this announcement? It will move out of the active list.");
    if (!confirmed) return;

    try {
      await archiveAnnouncement(announcement.id);
      toast.success("Announcement archived");
      await loadAnnouncements();
    } catch (error) {
      console.error("archive announcement", error);
      const message = error?.response?.data?.message || "Failed to archive announcement";
      toast.error(message);
    }
  }

  function renderStatusBadge(status) {
    const label = status.toUpperCase();
    return <span className={`announcement-status status-${status}`}>{label}</span>;
  }

  return (
    <div className="admin-announcements-page">
      <header className="page-header">
        <div>
          <h1>Announcements</h1>
          <p>Create and monitor calls for teacher applications.</p>
        </div>
        <button type="button" className="primary-btn" onClick={() => openModal("create")}>
          New Announcement
        </button>
      </header>

      <div className="announcements-filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by title, school, position, or description"
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status}
          onChange={(event) => updateFilter("status", event.target.value)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      {loading && <p className="empty-state">Loading announcements...</p>}
      {!loading && filteredAnnouncements.length === 0 && (
        <p className="empty-state">No announcements match the selected filters.</p>
      )}

      <div className="announcements-list">
        {filteredAnnouncements.map((announcement) => {
          const position = announcement.positionLabel || getPositionLabel(announcement.positionCode);
          const level = getGradeLevelLabel(announcement.gradeLevelCode) || announcement.gradeLevelCode;
          const attachmentUrl = announcement.attachmentPath ? `${API_ROOT}/uploads/${announcement.attachmentPath}` : null;
          const locked = announcement.status !== "open";
          return (
            <article key={announcement.id} className={`announcement-card ${announcement.status}`}>
              <header className="announcement-card-header">
                <div>
                  <h2>{announcement.title || position || announcement.positionCode}</h2>
                  {(position || announcement.positionCode) && (
                    <p className="announcement-subtitle">{position || announcement.positionCode}</p>
                  )}
                  <p className="announcement-meta">
                    Level: <strong>{announcement.gradeLevelCode}</strong> • School: <strong>{announcement.school || "--"}</strong>
                  </p>
                </div>
                <div className="announcement-card-actions">
                  {renderStatusBadge(announcement.status)}
                  <button type="button" className="outline-btn" onClick={() => openModal("edit", announcement)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="outline-btn danger"
                    onClick={() => handleArchive(announcement)}
                    disabled={announcement.status === "archived"}
                  >
                    Archive
                  </button>
                </div>
              </header>

              <div className="announcement-details">
                <div>
                  <span className="detail-label">Deadline</span>
                  <span className="detail-value">{formatDate(announcement.deadline)}</span>
                </div>
                <div>
                  <span className="detail-label">Vacancies</span>
                  <span className="detail-value">{announcement.vacancies != null ? announcement.vacancies : "--"}</span>
                </div>
                <div>
                  <span className="detail-label">Applications</span>
                  <span className="detail-value">{announcement.applicationCount || 0}</span>
                </div>
                <div>
                  <span className="detail-label">Status</span>
                  <span className="detail-value">{announcement.status || "--"}</span>
                </div>
                <div>
                  <span className="detail-label">Posted</span>
                  <span className="detail-value">{formatDate(announcement.createdAt)}</span>
                </div>
                <div>
                  <span className="detail-label">Updated</span>
                  <span className="detail-value">{formatDate(announcement.updatedAt)}</span>
                </div>
              </div>

              {announcement.description && (
                <div className="announcement-description-block">
                  <span className="detail-label">Description</span>
                  <p className="announcement-description">{announcement.description}</p>
                </div>
              )}

              <footer className="announcement-footer">
                <div>
                  <span className="detail-label">Posted</span>
                  <span className="detail-value">{formatDate(announcement.createdAt)}</span>
                </div>
                <div>
                  <span className="detail-label">Last Updated</span>
                  <span className="detail-value">{formatDate(announcement.updatedAt)}</span>
                </div>
                <div className="announcement-links">
                  {attachmentUrl ? (
                    <EvidenceLinkButton
                      href={attachmentUrl}
                      onOpen={evidence.openEvidence}
                      label="View Attachment"
                    />
                  ) : (
                    <span className="detail-value">No Attachment</span>
                  )}
                </div>
              </footer>

              {announcement.hasApplications && (
                <div className="announcement-lock-note">
                  Position and level are locked because teachers have applied.
                </div>
              )}

              {locked && (
                <div className="announcement-lock-note subtle">
                  Actions are limited because this announcement is no longer open.
                </div>
              )}
            </article>
          );
        })}
      </div>

      {modal && (
        <div className="announcement-modal-backdrop" onClick={closeModal}>
          <div className="announcement-modal" onClick={(event) => event.stopPropagation()}>
            <header className="modal-header">
              <h2>{modal.mode === "create" ? "Create Announcement" : "Edit Announcement"}</h2>
              <button type="button" className="modal-close" onClick={closeModal}>×</button>
            </header>

            <form className="announcement-form" onSubmit={handleSubmit}>
              <label className="form-field">
                <span>Title</span>
                <input
                  type="text"
                  value={modal.form.title}
                  onChange={(event) => handleFormChange("title", event.target.value)}
                  required
                />
              </label>

              <label className="form-field">
                <span>Position Applied For</span>
                <select
                  value={modal.form.positionCode}
                  onChange={(event) => handleFormChange("positionCode", event.target.value)}
                  disabled={modal.mode === "edit" && modal.hasApplications}
                >
                  <option value="">Select position</option>
                  {POSITION_TITLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Level</span>
                <select
                  value={modal.form.gradeLevelCode}
                  onChange={(event) => handleFormChange("gradeLevelCode", event.target.value)}
                  disabled={modal.mode === "edit" && modal.hasApplications}
                >
                  <option value="">Select level</option>
                  {GRADE_LEVEL_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>School</span>
                <input
                  type="text"
                  value={modal.form.school}
                  onChange={(event) => handleFormChange("school", event.target.value)}
                />
              </label>

              <label className="form-field">
                <span>Deadline</span>
                <input
                  type="date"
                  value={modal.form.deadline}
                  onChange={(event) => handleFormChange("deadline", event.target.value)}
                />
              </label>

              <label className="form-field">
                <span>No. of Vacancies</span>
                <input
                  type="number"
                  min="0"
                  value={modal.form.vacancies}
                  onChange={(event) => handleFormChange("vacancies", event.target.value)}
                />
              </label>

              <label className="form-field">
                <span>Description / Details</span>
                <textarea
                  rows={4}
                  value={modal.form.description}
                  onChange={(event) => handleFormChange("description", event.target.value)}
                  placeholder="Provide summary of qualifications, instructions, or additional notes"
                />
              </label>

              <label className="form-field">
                <span>Attachment (Optional)</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(event) => handleFormChange("attachment", event.target.files?.[0] || null)}
                />
                {modal.currentAttachment && !modal.form.attachment && (
                  <small className="attachment-note">
                    Current: {" "}
                    <button
                      type="button"
                      className="attachment-link-btn"
                      onClick={() => evidence.openEvidence(`${API_ROOT}/uploads/${modal.currentAttachment}`)}
                    >
                      View existing file
                    </button>
                  </small>
                )}
                {modal.mode === "edit" && modal.currentAttachment && (
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={modal.form.removeAttachment}
                      onChange={(event) => handleFormChange("removeAttachment", event.target.checked)}
                    />
                    Remove existing attachment
                  </label>
                )}
              </label>

              <label className="form-field">
                <span>Status</span>
                <select
                  value={modal.form.status}
                  onChange={(event) => handleFormChange("status", event.target.value)}
                >
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="archived">Archived</option>
                </select>
              </label>

              <footer className="modal-footer">
                <button type="button" className="outline-btn" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="primary-btn" disabled={submitting}>
                  {submitting ? "Saving..." : modal.mode === "create" ? "Save Announcement" : "Update Announcement"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
      {evidence.modal}
    </div>
  );
}

function getPositionLabel(code) {
  if (!code) return null;
  const match = POSITION_TITLE_OPTIONS.find((option) => option.value === code);
  return match ? match.label : null;
}
