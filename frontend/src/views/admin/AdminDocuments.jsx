import "./AdminDocuments.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { API_ROOT, adminListAchievements, adminReviewAchievement } from "../../services/achievementsApi";

const SECTION_FILTERS = [
  { key: "documents", label: "Required Documents" },
  { key: "ipcrf", label: "IPCRF Records" },
  { key: "achievements", label: "Achievements" }
];

export default function AdminDocuments() {
  const [teachers, setTeachers] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [achievementExpanded, setAchievementExpanded] = useState({});
  const [visibleSections, setVisibleSections] = useState({
    documents: true,
    ipcrf: true,
    achievements: true
  });

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    try {
      const headers = { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
      const [res, ipRes, achievementRes] = await Promise.all([
        axios.get("/api/admin/documents", headers),
        axios.get("/api/ipcrf/admin/all", headers),
        adminListAchievements({ status: "Pending,Returned,Rejected,Approved" })
      ]);

      const ipcrfRecords = ipRes.data || [];
      const achievements = Array.isArray(achievementRes.data) ? achievementRes.data : [];

      const grouped = {};

      // Group regular documents
      res.data.forEach(doc => {
        const tid = doc.teacherId;

        if (!grouped[tid]) {
          grouped[tid] = {
            teacherId: tid,
            email: doc.User.email,
            documents: {},
            ipcrf: [],
            achievements: []
          };
        }

        grouped[tid].documents[doc.docType] = {
          ...doc,
          label: doc.DocumentType?.label || doc.docType,
          docTypeActive: doc.DocumentType?.isActive,
          allowUpload: doc.DocumentType?.allowUpload
        };
      });

      // Add IPCRF into each teacher’s record
      ipcrfRecords.forEach(ip => {
        const tid = ip.teacher_id;
        if (!grouped[tid]) {
          grouped[tid] = {
            teacherId: tid,
            email: ip.email,
            documents: {},
            ipcrf: [],
            achievements: []
          };
        }
        grouped[tid].ipcrf.push(ip);
      });

      // Group achievements
      achievements.forEach((achievement) => {
        const tid = achievement.teacherId || achievement.teacher_id;
        if (!tid) return;

        if (!grouped[tid]) {
          grouped[tid] = {
            teacherId: tid,
            email: achievement.teacher?.email,
            documents: {},
            ipcrf: [],
            achievements: []
          };
        }

        if (!grouped[tid].email) {
          grouped[tid].email = achievement.teacher?.email;
        }

        grouped[tid].achievements.push(achievement);
      });

      const teacherList = Object.values(grouped).map((teacher) => {
        const docEntries = Object.entries(teacher.documents || {});
        docEntries.sort(([, a], [, b]) => {
          const labelA = (a.label || a.docType || "").toLowerCase();
          const labelB = (b.label || b.docType || "").toLowerCase();
          if (labelA === labelB) {
            return (a.id || 0) - (b.id || 0);
          }
          return labelA.localeCompare(labelB);
        });
        const sortedDocs = {};
        docEntries.forEach(([key, value]) => {
          sortedDocs[key] = value;
        });
        teacher.documents = sortedDocs;

        teacher.ipcrf = [...teacher.ipcrf].sort((a, b) => {
          const yearA = a.year ?? 0;
          const yearB = b.year ?? 0;
          if (yearA === yearB) {
            return (a.id ?? 0) - (b.id ?? 0);
          }
          return yearA - yearB;
        });

        teacher.achievements = [...teacher.achievements].sort((a, b) => {
          const titleA = (a.title || "").toLowerCase();
          const titleB = (b.title || "").toLowerCase();
          if (titleA === titleB) {
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateA - dateB;
          }
          return titleA.localeCompare(titleB);
        });

        return teacher;
      });

      teacherList.sort((a, b) => {
        const labelA = (a.email || `Teacher ${a.teacherId}`).toLowerCase();
        const labelB = (b.email || `Teacher ${b.teacherId}`).toLowerCase();
        if (labelA === labelB) {
          return (a.teacherId || 0) - (b.teacherId || 0);
        }
        return labelA.localeCompare(labelB);
      });

      setTeachers(teacherList);
      setAchievementExpanded({});

    } catch (err) {
      console.error(err);
    }
  }

  function toggleExpand(id) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function getStatus(teacher) {
    const docs = Object.values(teacher.documents || {});
    const ip = teacher.ipcrf || [];
    const achievements = teacher.achievements || [];

    const statuses = [
      ...docs.map((d) => (d.status || "").toLowerCase()),
      ...ip.map((r) => (r.status || "").toLowerCase()),
      ...achievements.map((a) => (a.status || "").toLowerCase())
    ];

    if (statuses.some((status) => status === "pending" || status === "returned")) {
      return "pending";
    }

    if (statuses.includes("rejected")) {
      return "rejected";
    }

    if (statuses.length > 0 && statuses.every((status) => status === "approved")) {
      return "approved";
    }

    return "incomplete";
  }

  async function approveIPCRF(id) {
    try {
      await axios.put(`/api/ipcrf/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function rejectIPCRF(id) {
    const notes = prompt("Enter rejection notes:");
    if (!notes) return;

    try {
      await axios.put(`/api/ipcrf/${id}/reject`, { admin_notes: notes }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function approveDoc(id) {
    try {
      await axios.put(`/api/admin/documents/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function rejectDoc(id) {
    const notes = prompt("Enter rejection message:");
    if (!notes) return;

    try {
      await axios.put(`/api/admin/documents/${id}/reject`, { adminFeedback: notes }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function approveAchievement(id) {
    try {
      await adminReviewAchievement(id, { status: "Approved" });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function rejectAchievement(id) {
    const comments = prompt("Enter rejection comments:");
    if (!comments) return;

    try {
      await adminReviewAchievement(id, { status: "Rejected", reviewer_comments: comments });
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  function toggleAchievementDetails(id) {
    setAchievementExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleSectionVisibility(key) {
    setVisibleSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function viewAchievementEvidence(achievement) {
    const files = achievement.files || [];
    if (!files.length) {
      alert("No evidence uploaded for this achievement.");
      return;
    }

    const firstFile = files[0];
    const url = firstFile.fileUrl && firstFile.fileUrl.startsWith("http")
      ? firstFile.fileUrl
      : `${API_ROOT}/${String(firstFile.fileUrl || "").replace(/^\/+/g, "")}`;

    window.open(url, "_blank", "noopener");
  }

  function formatDate(value) {
    if (!value) return "Not specified";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  const filteredTeachers = teachers.filter(t => {
    const match = t.email.toLowerCase().includes(search.toLowerCase());
    if (!match) return false;

    const status = getStatus(t);
    if (filter === "all") return true;
    return status === filter;
  });

  return (
    <div className="admin-docs-container">
      <h1>Document Review</h1>
      <p className="subtitle">Review submissions and approve documents</p>

      {/* Search & Filters */}
      <div className="admin-controls">
        <input
          type="text"
          className="search-input"
          placeholder="Search by email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="filters">
          {["all", "pending", "approved", "rejected", "incomplete"].map(f => (
            <button
              key={f}
              className={`filter-btn ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="section-filter">
          {SECTION_FILTERS.map((option) => (
            <label key={option.key} className="section-filter-option">
              <input
                type="checkbox"
                checked={visibleSections[option.key]}
                onChange={() => toggleSectionVisibility(option.key)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Teacher cards */}
      <div className="teacher-doc-list">
        {filteredTeachers.map(t => {
          const status = getStatus(t);
          const teacherLabel = t.email || `Teacher ${t.teacherId}`;
          const documentList = Object.values(t.documents || {});
          const ipcrfList = t.ipcrf || [];
          const achievementsList = t.achievements || [];

          return (
            <div key={t.teacherId} className="teacher-collapse-card">
              <div className="teacher-header" onClick={() => toggleExpand(t.teacherId)}>
                <div>
                  <h3>{teacherLabel}</h3>
                  <p className="teacher-id">Teacher ID: {t.teacherId}</p>
                </div>
                <span className={`status-badge ${status}`}>{status.toUpperCase()}</span>
              </div>

              {expanded[t.teacherId] && (
                <div className="teacher-body">
                  {(() => {
                    const sections = [
                      {
                        key: "documents",
                        title: "Required Documents",
                        content: () => (
                          documentList.length === 0 ? (
                            <p className="empty-section">No documents submitted.</p>
                          ) : (
                            documentList.map((d) => (
                              <div key={d.id} className="doc-row">
                                <p>
                                  {d.label}
                                  {d.docTypeActive === false && (
                                    <span className="doc-archived-tag">ARCHIVED</span>
                                  )}
                                  {d.docTypeActive !== false && d.allowUpload === false && (
                                    <span className="doc-upload-tag">UPLOADS OFF</span>
                                  )}
                                </p>

                                <span className={`doc-status ${d.status}`}>
                                  {d.status.toUpperCase()}
                                </span>

                                <div className="doc-actions">
                                  <button className="doc-btn view-btn"
                                    onClick={() => window.open(d.driveLink, "_blank")}>
                                    View
                                  </button>

                                  <button className="doc-btn approve-btn" onClick={() => approveDoc(d.id)}>
                                    Approve
                                  </button>

                                  <button className="doc-btn reject-btn" onClick={() => rejectDoc(d.id)}>
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))
                          )
                        )
                      },
                      {
                        key: "ipcrf",
                        title: "IPCRF Records",
                        content: () => (
                          ipcrfList.length === 0 ? (
                            <p className="empty-section">No IPCRF submitted.</p>
                          ) : (
                            ipcrfList.map((ip) => (
                              <div key={ip.id} className="doc-row">
                                <p>
                                  IPCRF {ip.year} — Rating: {ip.rating}
                                </p>

                                <span className={`doc-status ${ip.status}`}>
                                  {ip.status.toUpperCase()}
                                </span>

                                <div className="doc-actions">
                                  <button
                                    className="doc-btn view-btn"
                                    onClick={() => {
                                      const href = `${API_ROOT}/${String(ip.file_path || "").replace(/^\/+/g, "")}`;
                                      window.open(href, "_blank", "noopener");
                                    }}
                                  >
                                    View
                                  </button>

                                  <button
                                    className="doc-btn approve-btn"
                                    onClick={() => approveIPCRF(ip.id)}
                                  >
                                    Approve
                                  </button>

                                  <button
                                    className="doc-btn reject-btn"
                                    onClick={() => rejectIPCRF(ip.id)}
                                  >
                                    Reject
                                  </button>
                                </div>

                                {ip.admin_notes && (
                                  <p className="admin-note-text">Admin notes: {ip.admin_notes}</p>
                                )}
                              </div>
                            ))
                          )
                        )
                      },
                      {
                        key: "achievements",
                        title: "Achievements",
                        content: () => (
                          achievementsList.length === 0 ? (
                            <p className="empty-section">No achievements submitted.</p>
                          ) : (
                            achievementsList.map((achievement) => {
                              const statusClass = (achievement.status || "").toLowerCase();
                              const statusLabel = achievement.status ? achievement.status.toUpperCase() : "UNSET";
                              const isApproved = achievement.status === "Approved";
                              const isRejected = achievement.status === "Rejected";

                              return (
                                <div key={achievement.id} className="achievement-block">
                                  <div className="doc-row achievement-summary-row">
                                    <div>
                                      <p className="achievement-title">
                                        {achievement.title}
                                        <button
                                          type="button"
                                          className="details-toggle"
                                          onClick={() => toggleAchievementDetails(achievement.id)}
                                        >
                                          {achievementExpanded[achievement.id] ? "Hide details" : "View details"}
                                        </button>
                                      </p>
                                      <p className="achievement-meta">
                                        {achievement.category} • {achievement.level} • Role: {achievement.role}
                                      </p>
                                      <p className="achievement-meta">
                                        Submitted {formatDate(achievement.createdAt)} • Achievement Date: {formatDate(achievement.dateOfAchievement)}
                                      </p>
                                    </div>
                                    <span className={`doc-status ${statusClass}`}>
                                      {statusLabel}
                                    </span>

                                    <div className="doc-actions">
                                      <button
                                        className="doc-btn view-btn"
                                        onClick={() => viewAchievementEvidence(achievement)}
                                      >
                                        View
                                      </button>

                                      <button
                                        className="doc-btn approve-btn"
                                        onClick={() => approveAchievement(achievement.id)}
                                        disabled={isApproved}
                                      >
                                        Approve
                                      </button>

                                      <button
                                        className="doc-btn reject-btn"
                                        onClick={() => rejectAchievement(achievement.id)}
                                        disabled={isRejected}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </div>

                                  {achievementExpanded[achievement.id] && (
                                    <div className="achievement-details">
                                      <div className="achievement-detail-grid">
                                        <p><strong>School Year:</strong> {achievement.schoolYear || "Not specified"}</p>
                                        <p><strong>Quarter:</strong> {achievement.quarter || "Not specified"}</p>
                                        <p><strong>PPST Domain:</strong> {achievement.ppstDomain}</p>
                                        {achievement.ppstIndicator && (
                                          <p><strong>PPST Indicator:</strong> {achievement.ppstIndicator}</p>
                                        )}
                                        {achievement.trainingHours && (
                                          <p><strong>Training Hours:</strong> {achievement.trainingHours}</p>
                                        )}
                                        {achievement.issuingOrganization && (
                                          <p><strong>Issuing Organization:</strong> {achievement.issuingOrganization}</p>
                                        )}
                                      </div>

                                      <div className="achievement-description">
                                        <h5>Summary</h5>
                                        <p>{achievement.shortDescription || "No short description provided."}</p>
                                        <h5>Narrative</h5>
                                        <p>{achievement.detailedNarrative || "No narrative provided."}</p>
                                      </div>

                                      <div className="achievement-files">
                                        <h5>Evidence</h5>
                                        {achievement.files && achievement.files.length > 0 ? (
                                          <ul>
                                            {achievement.files.map((file) => {
                                              const href = file.fileUrl && file.fileUrl.startsWith("http")
                                                ? file.fileUrl
                                                : `${API_ROOT}/${String(file.fileUrl || "").replace(/^\/+/g, "")}`;

                                              return (
                                                <li key={file.id}>
                                                  <a href={href} target="_blank" rel="noopener noreferrer">
                                                    {file.fileName || "Attachment"}
                                                  </a>
                                                  {file.fileType && <span className="file-type">{file.fileType}</span>}
                                                </li>
                                              );
                                            })}
                                          </ul>
                                        ) : (
                                          <p>No supporting files uploaded.</p>
                                        )}
                                      </div>

                                      {achievement.reviewerComments && (
                                        <p className="admin-note-text">Previous review notes: {achievement.reviewerComments}</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )
                        )
                      }
                    ];

                    const activeSections = sections.filter((section) => visibleSections[section.key]);

                    if (activeSections.length === 0) {
                      return (
                        <p className="empty-section">No sections selected. Enable a section above to view submissions.</p>
                      );
                    }

                    return activeSections.map((section, index) => (
                      <div key={section.key}>
                        <div className="section-block">
                          <h4>{section.title}</h4>
                          {section.content()}
                        </div>
                        {index < activeSections.length - 1 && <hr className="section-divider" />}
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
