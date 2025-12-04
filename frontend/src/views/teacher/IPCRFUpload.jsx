import "./IPCRFUpload.css";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function IPCRFUpload() {
  const [file, setFile] = useState(null);
  const [rating, setRating] = useState("");
  const [year, setYear] = useState("");
  const [notes, setNotes] = useState("");
  const [records, setRecords] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  const teacherId = localStorage.getItem("userId");

  // Load IPCRF Records
  useEffect(() => {
    loadRecords();
  }, []);

  async function loadRecords() {
    if (!teacherId) return;

    try {
      const res = await axios.get(
        `http://localhost:5000/api/ipcrf/teacher/${teacherId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      setRecords(res.data || []);
    } catch (err) {
      console.error("Fetch error:", err);
      setRecords([]);
    }
  }

  function resetForm() {
    setYear("");
    setRating("");
    setNotes("");
    setFile(null);
    setEditingId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function startEdit(record) {
    setEditingId(record.id);
    setYear(record.year);
    setRating(record.rating ? String(record.rating) : "");
    setNotes(record.notes || "");
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast.info("Update the file and submit to resubmit this IPCRF.");
  }

  // Handle Upload
  async function handleSubmit(e) {
    e.preventDefault();

    if (!teacherId) {
      toast.error("Teacher ID missing. Please log in again.");
      return;
    }

    if (!file) return toast.error("Please upload a PDF file.");
    if (!rating) return toast.error("Please enter a rating.");
    if (!year) return toast.error("Please select a school year.");

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("rating", rating);
      formData.append("year", year);
      formData.append("notes", notes);

      const url = editingId
        ? `http://localhost:5000/api/ipcrf/${editingId}/resubmit?teacher_id=${teacherId}`
        : `http://localhost:5000/api/ipcrf/upload?teacher_id=${teacherId}`;

      const method = editingId ? axios.put : axios.post;

      await method(
        url,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
        }
      );

      toast.success(editingId ? "IPCRF resubmitted." : "IPCRF uploaded successfully!");
      resetForm();
      loadRecords();

    } catch (err) {
      console.error(err);
      const message = err.response?.data?.message || "Upload failed.";
      toast.error(message);

      const conflictId = err.response?.data?.recordId;
      if (conflictId) {
        const match = records.find(rec => rec.id === conflictId);
        if (match) {
          startEdit(match);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ipcrf-container">
      <h1>IPCRF Upload</h1>
      <p className="ipcrf-subtitle">Upload your IPCRF form and record your rating for tracking.</p>

      {editingId && (
        <div className="ipcrf-edit-banner">
          Editing rejected IPCRF for SY {year}. Update the file and submit to resubmit.
          <button
            type="button"
            className="cancel-edit-btn"
            onClick={resetForm}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>
      )}

      <form className="ipcrf-form" onSubmit={handleSubmit}>
        <label>School Year</label>
        <select
          className="input-field"
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
          disabled={!!editingId}
        >
          <option value="">Select Year</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
          <option value="2023">2023</option>
          <option value="2022">2022</option>
        </select>

        <label>IPCRF Rating (e.g., 4.5)</label>
        <input
          type="number"
          step="0.1"
          min="1"
          max="5"
          className="input-field"
          placeholder="Enter rating"
          required
          value={rating}
          onChange={(e) => setRating(e.target.value)}
        />

        <label>Upload IPCRF File (PDF)</label>
        <input
          type="file"
          accept=".pdf"
          className="input-field"
          required
          ref={fileInputRef}
          onChange={(e) => setFile(e.target.files[0])}
        />

        <label>Notes (Optional)</label>
        <textarea
          className="input-field textarea"
          placeholder="Additional notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        ></textarea>

        <button className="save-btn" type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : editingId ? "Resubmit IPCRF" : "Upload IPCRF"}
        </button>
      </form>

      <h2 className="records-title">Your IPCRF Records</h2>

      <table className="ipcrf-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Rating</th>
            <th>Status</th>
            <th>File</th>
            <th>Admin Notes</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan="6" className="empty-state">No IPCRF records yet.</td>
            </tr>
          ) : (
            records.map((rec) => (
              <tr key={rec.id}>
                <td>{rec.year}</td>
                <td>{rec.rating}</td>
                <td className={`status-cell ${rec.status || ""}`}>
                  {rec.status ? rec.status.toUpperCase() : "—"}
                </td>
                <td>
                  <a
                    href={`http://localhost:5000/${rec.file_path}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View
                  </a>
                </td>
                <td>{rec.admin_notes || "—"}</td>
                <td className="actions-cell">
                  {rec.status === "rejected" ? (
                    <button
                      type="button"
                      className="table-action-btn"
                      onClick={() => startEdit(rec)}
                    >
                      Edit &amp; Resubmit
                    </button>
                  ) : rec.status === "pending" ? (
                    <span className="pending-label">Awaiting review</span>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
