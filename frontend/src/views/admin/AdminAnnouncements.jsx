import "./AdminAnnouncements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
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
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

const defaultForm = {
  positionId: "",
  level: "",
  school: "",
  deadline: "",
  vacancies: 1,
  description: "",
  attachmentUrl: ""
};

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [positions, setPositions] = useState([]);
  const [positionsLoading, setPositionsLoading] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ status: "all", level: "all", search: "" });
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    loadAnnouncements();
  }, []);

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
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm(defaultForm);
    setEditingId(null);
  }

  function handleFormChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.positionId || !form.level || !form.school || !form.deadline) {
      toast.error("Please complete all required fields.");
      return;
    }

    setSubmitting(true);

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
      setSubmitting(false);
    }
  }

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
      toast.error(message);
    }
  }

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
