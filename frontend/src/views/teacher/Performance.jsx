import "./Performance.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  listPerformanceRecords,
  createPerformanceRecord,
  resubmitPerformanceRecord,
  deletePerformanceRecord,
  API_ROOT
} from "../../services/performanceApi";
import { getAuthUserId } from "../../services/authStorage";

const INITIAL_FORM = {
  year: "",
  rating: "",
  evidenceLink: ""
};

function deriveAdjectival(rating) {
  if (rating >= 4.5) return "Outstanding";
  if (rating >= 3.5) return "Very Satisfactory";
  if (rating >= 2.5) return "Satisfactory";
  if (rating >= 1.5) return "Unsatisfactory";
  if (rating >= 1.0) return "Poor";
  return "Not rated";
}

function deriveStatus(rating) {
  if (rating == null || Number.isNaN(rating)) return "Not evaluated";
  return rating >= 2.5 ? "MET" : "NOT MET";
}

function formatRating(value) {
  if (value == null) return "--";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "--";
  return numeric.toFixed(2);
}

function resolveEvidenceLink(path) {
  if (!path) return null;
  if (/^https?:/i.test(path)) {
    return path;
  }

  return `${API_ROOT}/${String(path).replace(/^[\\/]+/, "")}`;
}

export default function Performance() {
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const evidence = useEvidenceViewer();

  const teacherId = getAuthUserId();

  useEffect(() => {
    refreshRecords();
  }, []);

  async function refreshRecords() {
    if (!teacherId) return;

    try {
      setLoading(true);
      const response = await listPerformanceRecords(teacherId);
      const data = Array.isArray(response.data) ? response.data : [];
      const sorted = data.sort((a, b) => (b.year || 0) - (a.year || 0));
      setRecords(sorted);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load performance records");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm({ ...INITIAL_FORM });
    setEditingRecord(null);
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validateForm() {
    if (!form.year) {
      toast.error("Select a school year");
      return false;
    }

    if (!form.rating) {
      toast.error("Enter the final IPCRF rating");
      return false;
    }

    const numericRating = Number(form.rating);
    if (Number.isNaN(numericRating)) {
      toast.error("Final rating must be a number");
      return false;
    }

    if (numericRating < 1 || numericRating > 5) {
      toast.error("Final rating must be between 1.00 and 5.00");
      return false;
    }

    const decimalPlaces = (form.rating.split(".")[1] || "").length;
    if (decimalPlaces > 2) {
      toast.error("Final rating can have up to two decimal places");
      return false;
    }

    if (!form.evidenceLink.trim()) {
      toast.error("Provide the evidence link");
      return false;
    }

    return true;
  }

  function buildPayload() {
    const numericRating = Number(form.rating);
    return {
      year: editingRecord ? undefined : Number(form.year),
      rating: Math.round(numericRating * 100) / 100,
      evidenceLink: form.evidenceLink.trim(),
      notes: null
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    if (!teacherId) {
      toast.error("Teacher details missing. Please re-login.");
      return;
    }

    const payload = buildPayload();
    setSubmitting(true);

    try {
      if (editingRecord) {
        await resubmitPerformanceRecord(editingRecord.id, teacherId, payload);
        toast.success("Performance record resubmitted for review");
      } else {
        await createPerformanceRecord(teacherId, payload);
        toast.success("Performance record submitted");
      }

      resetForm();
      refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to save performance record";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(record) {
    setEditingRecord(record);
    setForm({
      year: String(record.year),
      rating: formatRating(record.rating),
      evidenceLink: record.file_path || ""
    });
    toast.info("Update the rating or link, then save to resubmit.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const numericRating = Number(form.rating);
  const adjectival = Number.isNaN(numericRating) ? "--" : deriveAdjectival(numericRating);
  const performanceMet = Number.isNaN(numericRating) ? "--" : deriveStatus(numericRating);

  const hasRejectedRecords = useMemo(
    () => records.some((record) => record.status === "rejected"),
    [records]
  );

  async function handleDelete(record) {
    if (!record || deletingId) return;
    const confirmed = window.confirm("Delete this IPCRF record? This action cannot be undone.");
    if (!confirmed) return;

    try {
      setDeletingId(record.id);
      await deletePerformanceRecord(record.id);
      if (editingRecord?.id === record.id) {
        resetForm();
      }
      toast.success("Performance record deleted");
      await refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to delete performance record";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="performance-page">
      <header className="performance-header">
        <h1>Performance</h1>
        <p className="subtitle">
          Submit your latest IPCRF rating. The system will derive the adjectival rating and performance status automatically.
        </p>
      </header>

      {editingRecord && (
        <div className="edit-banner">
          Editing performance record for SY {editingRecord.year}. Save changes to resubmit for review.
          <button type="button" className="banner-btn" onClick={resetForm} disabled={submitting}>
            Cancel
          </button>
        </div>
      )}

      <section className="performance-form-card">
        <h2>{editingRecord ? "Edit Performance Record" : "Add Performance"}</h2>
        <form className="performance-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>School Year *</span>
              <select
                value={form.year}
                onChange={(event) => handleFieldChange("year", event.target.value)}
                required
                disabled={Boolean(editingRecord)}
              >
                <option value="">Select school year</option>
                {Array.from({ length: 6 }).map((_, index) => {
                  const year = new Date().getFullYear() - index;
                  return (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="form-field">
              <span>Final IPCRF Rating *</span>
              <input
                type="number"
                min="1"
                max="5"
                step="0.01"
                value={form.rating}
                onChange={(event) => handleFieldChange("rating", event.target.value)}
                placeholder="e.g. 4.21"
                required
              />
            </label>

            <label className="form-field">
              <span>Evidence (Google Drive Link) *</span>
              <input
                type="url"
                value={form.evidenceLink}
                onChange={(event) => handleFieldChange("evidenceLink", event.target.value)}
                placeholder="https://drive.google.com/..."
                required
              />
            </label>
          </div>

          <div className="derived-grid">
            <div className="derived-card">
              <span>Adjectival Rating</span>
              <strong>{adjectival}</strong>
            </div>
            <div className="derived-card">
              <span>Performance Status</span>
              <strong>{performanceMet}</strong>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="secondary-btn" onClick={resetForm} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Saving..." : editingRecord ? "Save Changes" : "Save"}
            </button>
          </div>
        </form>
      </section>

      <section className="performance-records">
        <header className="section-header">
          <h2>Submitted Performance Records</h2>
          <span className="hint-text">
            Only records marked Rejected can be edited or deleted.
            {hasRejectedRecords ? " Select a rejected entry to make changes." : " Await the review decision before updating."}
          </span>
        </header>

        {loading ? (
          <p className="loading-text">Loading performance records...</p>
        ) : records.length === 0 ? (
          <p className="empty-state">No performance records submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>School Year</th>
                  <th>Rating</th>
                  <th>Adjectival</th>
                  <th>Status</th>
                  <th>Evidence</th>
                  <th>Review Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const ratingValue = Number(record.rating);
                  const adjectivalLabel = Number.isNaN(ratingValue) ? "--" : deriveAdjectival(ratingValue);
                  const performanceLabel = Number.isNaN(ratingValue) ? "--" : deriveStatus(ratingValue);
                  const reviewStatus = record.status ? record.status.toUpperCase() : "PENDING";
                  const evidenceHref = resolveEvidenceLink(record.file_path);
                  const canEdit = record.status === "rejected";
                  const canDelete = record.status === "rejected";

                  return (
                    <tr key={record.id}>
                      <td>{record.year}</td>
                      <td>{formatRating(record.rating)}</td>
                      <td>{adjectivalLabel}</td>
                      <td>{performanceLabel}</td>
                      <td>
                        {evidenceHref ? (
                          <EvidenceLinkButton
                            href={evidenceHref}
                            onOpen={evidence.openEvidence}
                            className="link"
                            label="View Evidence"
                          />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span className={`status-badge small ${reviewStatus.toLowerCase()}`}>{reviewStatus}</span>
                      </td>
                      <td>
                        {canEdit ? (
                          <>
                            <button
                              type="button"
                              className="table-btn"
                              onClick={() => handleEdit(record)}
                              disabled={deletingId === record.id}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="table-btn danger"
                              onClick={() => handleDelete(record)}
                              disabled={deletingId === record.id}
                            >
                              {deletingId === record.id ? "Deleting..." : "Delete"}
                            </button>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {evidence.modal}
    </div>
  );
}
