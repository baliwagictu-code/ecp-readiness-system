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
      const res = await axios.get("/api/admin/documents", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      console.log("RAW DOCS:", res.data);
      const grouped = {};

      res.data.forEach(doc => {
        const tid = doc.teacherId;

        if (!grouped[tid]) {
          grouped[tid] = {
            teacherId: tid,
            email: doc.User.email,
            documents: {},
          };
        }

        grouped[tid].documents[doc.docType] = {
          ...doc,
          label: doc.DocumentType.label
        };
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

    if (docs.some(d => d.status === "pending")) return "pending";
    if (docs.some(d => d.status === "rejected")) return "rejected";
    if (docs.every(d => d.status === "approved")) return "approved";
    return "incomplete";
  }

  const filteredTeachers = teachers.filter(t => {
    const term = search.toLowerCase();
    const match =
      t.email.toLowerCase().includes(term) ||
      t.teacherId.toString().includes(term);

    if (!match) return false;

    const status = getStatus(t);

    if (filter === "all") return true;
    if (filter === "pending" && status === "pending") return true;
    if (filter === "approved" && status === "approved") return true;
    if (filter === "rejected" && status === "rejected") return true;
    if (filter === "incomplete" && status === "incomplete") return true;

    return false;
  });

  async function approveDoc(id) {
    try {
      await axios.put(`/api/admin/documents/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      // Refresh the list after approving
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }

  async function rejectDoc(id) {
    try {
      await axios.put(`/api/admin/documents/${id}/reject`, {
        adminFeedback: "Rejected by admin"
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      // Refresh the list after rejecting
      loadDocuments();
    } catch (err) {
      console.error(err);
    }
  }


  return (
    <div className="admin-docs-container">

      <h1>Document Review</h1>
      <p className="subtitle">Review submissions and approve documents</p>

      {/* Search & Filters */}
      <div className="admin-controls">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name or ID..."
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
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Teacher Cards */}
      <div className="teacher-doc-list">
        {filteredTeachers.map(t => {
          const status = getStatus(t);

          return (
            <div key={t.teacherId} className="teacher-collapse-card">

              {/* Header */}
              <div className="teacher-header" onClick={() => toggleExpand(t.teacherId)}>
                <div>
                  <h3>{t.email.split("@")[0].replace(".", " ").toUpperCase()}</h3>
                  <p className="teacher-id">Teacher ID: {t.teacherId}</p>
                </div>

                <span className={`status-badge ${status}`}>
                  {status.toUpperCase()}
                </span>
              </div>

              {/* Body */}
              {expanded[t.teacherId] && (
                <div className="teacher-body">
                  {Object.values(t.documents).map(d => (
                    <div key={d.id} className="doc-row">
                      <p>{d.label}</p>

                      <span className={`doc-status ${d.status}`}>
                        {d.status.toUpperCase()}
                      </span>

                      <div className="doc-actions">
                        <button
                          className="doc-btn view-btn"
                          onClick={() => window.open(d.driveLink, "_blank")}
                        >
                          View
                        </button>

                        <button
                          className="doc-btn approve-btn"
                          onClick={() => approveDoc(d.id)}
                        >
                          Approve
                        </button>

                        <button
                          className="doc-btn reject-btn"
                          onClick={() => rejectDoc(d.id)}
                        >
                          Reject
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              )}

            </div>
          );
        })}
      </div>
    </div>
  );
}
