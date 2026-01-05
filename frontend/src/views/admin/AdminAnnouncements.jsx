import "./AdminAnnouncements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
<<<<<<< HEAD
import {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  archiveAnnouncement,
  closeAnnouncement,
  reopenAnnouncement,
  getAnnouncement
} from "../../services/announcementsApi";
import { listPositions } from "../../services/positionsApi";

const LEVEL_OPTIONS = ["ES", "JHS", "SHS", "SPED", "ALS"];
const STATUS_BADGES = {
  draft: "status-draft",
  open: "status-open",
  closed: "status-closed",
  archived: "status-archived"
};

function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function formatDateDisplay(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

<<<<<<< HEAD
const defaultForm = {
  positionId: "",
  level: "",
  school: "",
  deadline: "",
  vacancies: 1,
  description: "",
  attachmentUrl: ""
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
};

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
<<<<<<< HEAD
  const [positions, setPositions] = useState([]);
  const [positionsLoading, setPositionsLoading] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ status: "all", level: "all", search: "" });
  const [expandedId, setExpandedId] = useState(null);
=======
  const [filters, setFilters] = useState({ search: "", status: "all" });
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const evidence = useEvidenceViewer();
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

  useEffect(() => {
    loadAnnouncements();
  }, []);

<<<<<<< HEAD
  useEffect(() => {
    async function loadPositionOptions() {
      try {
        setPositionsLoading(true);
        const response = await listPositions();
        const data = Array.isArray(response.data) ? response.data : [];
        setPositions(data);
      } catch (error) {
        console.error("positions", error);
        const message = error?.response?.data?.message || "Failed to load positions";
        toast.error(message);
      } finally {
        setPositionsLoading(false);
      }
    }

    loadPositionOptions();
  }, []);

  async function loadAnnouncements() {
    try {
      setLoading(true);
      const response = await listAnnouncements();
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("announcement list", error);
      const message = error?.response?.data?.message || "Failed to load announcements";
      toast.error(message);
=======
  async function loadAnnouncements() {
    try {
      setLoading(true);
      const response = await listAnnouncementsAdmin();
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("load announcements", error);
      toast.error("Failed to load announcements");
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
    } finally {
      setLoading(false);
    }
  }

<<<<<<< HEAD
  function resetForm() {
    setForm(defaultForm);
    setEditingId(null);
  }

  function handleFormChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value
    }));
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
  }

  async function handleSubmit(event) {
    event.preventDefault();
<<<<<<< HEAD
    if (!form.positionId || !form.level || !form.school || !form.deadline) {
      toast.error("Please complete all required fields.");
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      return;
    }

    setSubmitting(true);

<<<<<<< HEAD
    const payload = {
      ...form,
      positionId: Number(form.positionId),
      vacancies: Number(form.vacancies) || 1
    };

    try {
      if (editingId) {
        await updateAnnouncement(editingId, payload);
        toast.success("Announcement updated");
        const refreshed = await getAnnouncement(editingId);
        setAnnouncements((prev) => {
          const next = prev.filter((item) => item.id !== editingId);
          return [...next, refreshed.data];
        });
      } else {
        const response = await createAnnouncement(payload);
        setAnnouncements((prev) => [response.data, ...prev]);
        toast.success("Announcement created");
      }
      resetForm();
    } catch (error) {
      console.error("announcement save", error);
      const message = error?.response?.data?.message || "Failed to save announcement";
      toast.error(message);
    } finally {
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      setSubmitting(false);
    }
  }

<<<<<<< HEAD
  async function handleStatusAction(id, action) {
    try {
      if (action === "archive") {
        await archiveAnnouncement(id);
        toast.success("Announcement archived");
      } else if (action === "close") {
        await closeAnnouncement(id);
        toast.success("Announcement closed");
      } else if (action === "reopen") {
        await reopenAnnouncement(id);
        toast.success("Announcement reopened");
      }
      await loadAnnouncements();
    } catch (error) {
      console.error("announcement status", error);
      const message = error?.response?.data?.message || "Failed to update announcement status";
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      toast.error(message);
    }
  }

<<<<<<< HEAD
  function beginEdit(announcement) {
    setEditingId(announcement.id);
    setForm({
      positionId: announcement.positionId,
      level: announcement.level,
      school: announcement.school,
      deadline: formatDateInput(announcement.deadline),
      vacancies: announcement.vacancies,
      description: announcement.description || "",
      attachmentUrl: announcement.attachmentUrl || ""
    });
  }

  const filteredAnnouncements = useMemo(() => {
    return announcements
      .filter((item) => {
        if (filters.status !== "all" && item.status !== filters.status) {
          return false;
        }
        if (filters.level !== "all" && item.level !== filters.level) {
          return false;
        }
        if (!filters.search.trim()) {
          return true;
        }
        const query = filters.search.trim().toLowerCase();
        const haystack = [
          item.school,
          item.position?.title,
          item.position?.code,
          item.description
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }, [announcements, filters]);

  return (
    <div className="announcements-container">
      <header className="announcements-header">
        <div>
          <h1>Announcements</h1>
          <p>Create and manage calls for applications. Editing of level and position locks once teachers apply.</p>
        </div>
        <button type="button" className="reset-btn" onClick={resetForm} disabled={submitting || !editingId}>
          Reset Form
        </button>
      </header>

      <section className="announcement-form-section">
        <h2>{editingId ? "Edit Announcement" : "Create Announcement"}</h2>
        <form className="announcement-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              Position Applied For
              <select
                value={form.positionId}
                onChange={(event) => handleFormChange("positionId", event.target.value)}
                disabled={submitting || (editingId && announcements.find((item) => item.id === editingId)?.lockedAt)}
              >
                <option value="">Select position</option>
                {positions.map((position) => (
                  <option key={position.id} value={position.id}>
                    {position.title}{position.code ? ` (${position.code})` : ""}
                  </option>
                ))}
              </select>
              {positionsLoading && <small className="helper">Loading positions...</small>}
            </label>

            <label className="form-field">
              Level
              <select
                value={form.level}
                onChange={(event) => handleFormChange("level", event.target.value)}
                disabled={submitting || (editingId && announcements.find((item) => item.id === editingId)?.lockedAt)}
              >
                <option value="">Select level</option>
                {LEVEL_OPTIONS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </label>

            <label className="form-field">
              School
              <input
                type="text"
                value={form.school}
                onChange={(event) => handleFormChange("school", event.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="form-field">
              Deadline
              <input
                type="date"
                value={form.deadline}
                onChange={(event) => handleFormChange("deadline", event.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="form-field">
              No. of Vacancies
              <input
                type="number"
                min="1"
                value={form.vacancies}
                onChange={(event) => handleFormChange("vacancies", event.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="form-field">
              Attachment (Optional)
              <input
                type="text"
                placeholder="https://..."
                value={form.attachmentUrl}
                onChange={(event) => handleFormChange("attachmentUrl", event.target.value)}
                disabled={submitting}
              />
            </label>
          </div>

          <label className="form-field full-width">
            Description / Details
            <textarea
              rows={4}
              value={form.description}
              onChange={(event) => handleFormChange("description", event.target.value)}
              disabled={submitting}
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Save Changes" : "Save Announcement"}
            </button>
          </div>
        </form>
      </section>

      <section className="announcement-list-section">
        <div className="list-header">
          <h2>Posted Announcements</h2>
          <div className="filters">
            <input
              type="text"
              placeholder="Search by school, position, or description"
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            />
            <select
              value={filters.level}
              onChange={(event) => setFilters((prev) => ({ ...prev, level: event.target.value }))}
            >
              <option value="all">All Levels</option>
              {LEVEL_OPTIONS.map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Loading announcements...</p>
        ) : !filteredAnnouncements.length ? (
          <p className="empty-state">No announcements found.</p>
        ) : (
          <div className="announcement-cards">
            {filteredAnnouncements.map((announcement) => {
              const isExpanded = expandedId === announcement.id;
              return (
                <div key={announcement.id} className="announcement-card">
                  <button type="button" className="card-header" onClick={() => setExpandedId(isExpanded ? null : announcement.id)}>
                    <div>
                      <h3>{announcement.position?.title} {announcement.position?.code ? `(${announcement.position.code})` : ""}</h3>
                      <p className="card-subtitle">{announcement.level} • {announcement.school}</p>
                    </div>
                    <div className={`status-badge ${STATUS_BADGES[announcement.status] || ""}`}>
                      {announcement.status.toUpperCase()}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="card-body">
                      <dl className="detail-grid">
                        <div>
                          <dt>Deadline</dt>
                          <dd>{formatDateDisplay(announcement.deadline)}</dd>
                        </div>
                        <div>
                          <dt>Vacancies</dt>
                          <dd>{announcement.vacancies}</dd>
                        </div>
                        <div>
                          <dt>Applicants</dt>
                          <dd>{announcement.submittedCount}</dd>
                        </div>
                        <div>
                          <dt>Accepted</dt>
                          <dd>{announcement.acceptedCount}</dd>
                        </div>
                        <div>
                          <dt>Attachment</dt>
                          <dd>
                            {announcement.attachmentUrl ? (
                              <a href={announcement.attachmentUrl} target="_blank" rel="noopener noreferrer">View attachment</a>
                            ) : (
                              "None"
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>Locked</dt>
                          <dd>{announcement.lockedAt ? formatDateDisplay(announcement.lockedAt) : "Not yet"}</dd>
                        </div>
                      </dl>

                      <p className="description">{announcement.description || "No description provided."}</p>

                      <div className="card-actions">
                        <button type="button" className="outline-btn" onClick={() => beginEdit(announcement)} disabled={announcement.status === "archived"}>
                          Edit
                        </button>
                        {announcement.status === "open" && (
                          <button type="button" className="outline-btn" onClick={() => handleStatusAction(announcement.id, "close")}>
                            Close Posting
                          </button>
                        )}
                        {announcement.status === "closed" && announcement.deadline && new Date(announcement.deadline) > new Date() && (
                          <button type="button" className="outline-btn" onClick={() => handleStatusAction(announcement.id, "reopen")}>
                            Reopen Posting
                          </button>
                        )}
                        {announcement.status !== "archived" && (
                          <button type="button" className="outline-btn danger" onClick={() => handleStatusAction(announcement.id, "archive")}>
                            Archive
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
