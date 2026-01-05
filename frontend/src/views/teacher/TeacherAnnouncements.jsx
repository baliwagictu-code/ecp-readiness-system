import "./TeacherAnnouncements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  listAnnouncements,
  applyToAnnouncement,
  listTeacherApplications,
  getAnnouncement
} from "../../services/announcementsApi";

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

const STATUS_LABELS = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
  archived: "Archived"
};

export default function TeacherAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [appsLoading, setAppsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    loadAnnouncements();
    loadApplications();
  }, []);

  async function loadAnnouncements() {
    try {
      setLoading(true);
      const response = await listAnnouncements({ status: "open" });
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("teacher announcements", error);
      const message = error?.response?.data?.message || "Failed to load announcements";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function loadApplications() {
    try {
      setAppsLoading(true);
      const response = await listTeacherApplications();
      const data = Array.isArray(response.data) ? response.data : [];
      setApplications(data);
    } catch (error) {
      console.error("teacher applications", error);
      const message = error?.response?.data?.message || "Failed to load applications";
      toast.error(message);
    } finally {
      setAppsLoading(false);
    }
  }

  async function handleApply(id) {
    try {
      setSubmittingId(id);
      await applyToAnnouncement(id);
      toast.success("Application submitted! Check your application list for status.");
      const refreshed = await getAnnouncement(id);
      setAnnouncements((prev) => prev.map((item) => (item.id === id ? refreshed.data : item)));
      await loadApplications();
    } catch (error) {
      console.error("apply announcement", error);
      const message = error?.response?.data?.message || "Unable to submit application";
      toast.error(message);
    } finally {
      setSubmittingId(null);
    }
  }

  const filteredAnnouncements = useMemo(() => {
    if (!search.trim()) return announcements;
    const query = search.trim().toLowerCase();
    return announcements.filter((item) => {
      const haystack = [
        item.position?.title,
        item.position?.code,
        item.school,
        item.description
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [announcements, search]);

  return (
    <div className="teacher-announcements">
      <header className="page-header">
        <div>
          <h1>Announcements</h1>
          <p>Read the details carefully and apply before the deadline. Once accepted, other applications will auto-withdraw.</p>
        </div>
        <div className="search-box">
          <input
            type="text"
            placeholder="Search announcements"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </header>

      <section className="announcement-feed">
        <h2>Open Postings</h2>
        {loading ? (
          <p>Loading announcements...</p>
        ) : !filteredAnnouncements.length ? (
          <p className="empty">No active announcements right now.</p>
        ) : (
          <div className="cards">
            {filteredAnnouncements.map((announcement) => {
              const isExpanded = expandedId === announcement.id;
              const existingApplication = applications.find((app) => app.announcementId === announcement.id);
              return (
                <article key={announcement.id} className="announcement">
                  <button type="button" className="card-top" onClick={() => setExpandedId(isExpanded ? null : announcement.id)}>
                    <div>
                      <h3>{announcement.position?.title}</h3>
                      <p>{announcement.school}</p>
                    </div>
                    <div className="meta">
                      <span className={`status ${announcement.status}`}>{STATUS_LABELS[announcement.status] || announcement.status}</span>
                      <span className="deadline">Deadline: {formatDate(announcement.deadline)}</span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="card-body">
                      <dl className="info-grid">
                        <div>
                          <dt>Level</dt>
                          <dd>{announcement.level}</dd>
                        </div>
                        <div>
                          <dt>Vacancies</dt>
                          <dd>{announcement.vacancies}</dd>
                        </div>
                        <div>
                          <dt>Applicants so far</dt>
                          <dd>{announcement.submittedCount}</dd>
                        </div>
                        <div>
                          <dt>Accepted</dt>
                          <dd>{announcement.acceptedCount}</dd>
                        </div>
                      </dl>

                      <p className="description">{announcement.description || "No description provided."}</p>

                      {announcement.attachmentUrl && (
                        <a className="attachment" href={announcement.attachmentUrl} target="_blank" rel="noopener noreferrer">
                          View Attachment
                        </a>
                      )}

                      <div className="actions">
                        <button
                          type="button"
                          className="apply-btn"
                          onClick={() => handleApply(announcement.id)}
                          disabled={Boolean(existingApplication) || submittingId === announcement.id}
                        >
                          {existingApplication
                            ? "Already Applied"
                            : submittingId === announcement.id
                              ? "Submitting..."
                              : "Apply Now"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="application-history">
        <h2>My Applications</h2>
        {appsLoading ? (
          <p>Loading applications...</p>
        ) : !applications.length ? (
          <p className="empty">No applications submitted yet.</p>
        ) : (
          <div className="history-cards">
            {applications
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map((application) => (
                <div key={application.id} className="history-card">
                  <div>
                    <h3>{application.announcement?.position?.title}</h3>
                    <p className="muted">{application.announcement?.school}</p>
                  </div>
                  <div className="history-meta">
                    <span className={`status ${application.status}`}>{STATUS_LABELS[application.status] || application.status}</span>
                    <span>Applied: {formatDate(application.createdAt)}</span>
                    {application.applicationCode && <span>Code: {application.applicationCode}</span>}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
