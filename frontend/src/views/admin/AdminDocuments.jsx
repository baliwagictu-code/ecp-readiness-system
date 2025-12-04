import "./AdminDocuments.css";
import { useState, useEffect } from "react";
import axios from "axios";

export default function AdminDocuments() {
  const [teachers, setTeachers] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    try {
      // Fetch regular teacher documents
      const res = await axios.get("/api/admin/documents", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      // Fetch IPCRF records
      const ipRes = await axios.get("/api/ipcrf/admin/all", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      const ipcrfRecords = ipRes.data || [];

      const grouped = {};

      // Group regular documents
      res.data.forEach(doc => {
        const tid = doc.teacherId;

        if (!grouped[tid]) {
          grouped[tid] = {
            teacherId: tid,
            email: doc.User.email,
            documents: {},
            ipcrf: []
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
            ipcrf: []
          };
        }
        grouped[tid].ipcrf.push(ip);
      });

      setTeachers(Object.values(grouped));

    } catch (err) {
      console.error(err);
    }
  }

  function toggleExpand(id) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function getStatus(teacher) {
    const docs = Object.values(teacher.documents);
    const ip = teacher.ipcrf;

    if (docs.some(d => d.status === "pending") || ip.some(r => r.status === "pending"))
      return "pending";

    if (docs.some(d => d.status === "rejected") || ip.some(r => r.status === "rejected"))
      return "rejected";

    if (docs.length > 0 && docs.every(d => d.status === "approved") &&
        ip.length > 0 && ip.every(r => r.status === "approved"))
      return "approved";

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
      </div>

      {/* Teacher cards */}
      <div className="teacher-doc-list">
        {filteredTeachers.map(t => {
          const status = getStatus(t);

          return (
            <div key={t.teacherId} className="teacher-collapse-card">
              <div className="teacher-header" onClick={() => toggleExpand(t.teacherId)}>
                <div>
                  <h3>{t.email}</h3>
                  <p className="teacher-id">Teacher ID: {t.teacherId}</p>
                </div>
                <span className={`status-badge ${status}`}>{status.toUpperCase()}</span>
              </div>

              {expanded[t.teacherId] && (
                <div className="teacher-body">
                  {/* Regular documents */}
                  {Object.values(t.documents).map(d => (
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
                  ))}

                  <hr className="ipcrf-divider" />

                  {/* IPCRF Section */}
                  <h4>IPCRF Records</h4>

                  {(t.ipcrf.length === 0) ? (
                    <p className="empty-ipcrf">No IPCRF submitted.</p>
                  ) : (
                    t.ipcrf.map(ip => (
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
                            onClick={() =>
                              window.open(`http://localhost:5000/${ip.file_path}`, "_blank")
                            }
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
                  )}

                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
