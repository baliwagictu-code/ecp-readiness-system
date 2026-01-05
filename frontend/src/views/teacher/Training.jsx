import "./Training.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  TRAINING_TYPES,
  TRAINING_LEVELS,
  TRAINING_MODALITIES,
  listMyTraining,
  createTraining,
  updateTraining,
  deleteTraining
} from "../../services/trainingApi";

const INITIAL_FORM = {
  title: "",
  provider: "",
  startDate: "",
  endDate: "",
  hours: "",
  trainingType: "",
  level: "",
  modality: "",
  evidenceLink: ""
};

function formatDate(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

export default function Training() {
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    refreshRecords();
  }, []);

  async function refreshRecords() {
    try {
      setLoading(true);
      const res = await listMyTraining();
      const data = Array.isArray(res.data) ? res.data : [];
      const sorted = data.sort((a, b) => new Date(b.startDate || b.createdAt || 0) - new Date(a.startDate || a.createdAt || 0));
      setRecords(sorted);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load training records");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm({ ...INITIAL_FORM });
    setEditingId(null);
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validateForm() {
    if (!form.title.trim()) {
      toast.error("Training title is required");
      return false;
    }

    if (!form.provider.trim()) {
      toast.error("Provider name is required");
      return false;
    }

    if (!form.startDate) {
      toast.error("Start date is required");
      return false;
    }

    if (!form.endDate) {
      toast.error("End date is required");
      return false;
    }

    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      toast.error("Enter valid training dates");
      return false;
    }

    if (end < start) {
      toast.error("End date cannot be before the start date");
      return false;
    }

    const hoursValue = Number(form.hours);
    if (!form.hours || Number.isNaN(hoursValue) || hoursValue <= 0) {
      toast.error("Hours must be a positive number");
      return false;
    }

    if (!form.evidenceLink.trim()) {
      toast.error("Evidence link is required");
      return false;
    }

    return true;
  }

  function buildPayload() {
    const trimOrNull = (value) => {
      const trimmed = String(value || "").trim();
      return trimmed ? trimmed : null;
    };

    return {
      title: form.title.trim(),
      provider: form.provider.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      hours: Number(form.hours),
      trainingType: trimOrNull(form.trainingType),
      level: trimOrNull(form.level),
      modality: trimOrNull(form.modality),
      evidenceLink: form.evidenceLink.trim()
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    const payload = buildPayload();
    setSubmitting(true);

    try {
      if (editingId) {
        await updateTraining(editingId, payload);
        toast.success("Training record updated");
      } else {
        await createTraining(payload);
        toast.success("Training record submitted");
      }

      resetForm();
      refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to save training record";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(record) {
    setEditingId(record.id);
    setForm({
      title: record.title || "",
      provider: record.provider || "",
      startDate: record.startDate || "",
      endDate: record.endDate || "",
      hours: record.hours != null ? String(record.hours) : "",
      trainingType: record.trainingType || "",
      level: record.level || "",
      modality: record.modality || "",
      evidenceLink: record.evidenceLink || ""
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasRejectedRecords = useMemo(
    () => records.some((record) => record.status === "Rejected"),
    [records]
  );

  async function handleDelete(record) {
    if (deletingId) return;
    const confirmed = window.confirm("Delete this training record? This action cannot be undone.");
    if (!confirmed) return;

    setDeletingId(record.id);

    try {
      await deleteTraining(record.id);
      if (editingId === record.id) {
        resetForm();
      }
      toast.success("Training record deleted");
      await refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to delete training record";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="training-page">
      <header className="training-header">
        <h1>Training Records</h1>
        <p className="subtitle">
          Submit trainings, seminars, and professional development activities relevant to your Initial Evaluation.
        </p>
      </header>

      <section className="training-form-card">
        <h2>{editingId ? "Edit Training Record" : "Add Training"}</h2>
        <form className="training-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>Training Title *</span>
              <input
                type="text"
                value={form.title}
                onChange={(event) => handleFieldChange("title", event.target.value)}
                placeholder="e.g. National Reading Recovery Workshop"
                required
              />
            </label>

            <label className="form-field">
              <span>Provider *</span>
              <input
                type="text"
                value={form.provider}
                onChange={(event) => handleFieldChange("provider", event.target.value)}
                placeholder="e.g. DepEd Region IV-A"
                required
              />
            </label>

            <label className="form-field">
              <span>Type of Training</span>
              <select
                value={form.trainingType}
                onChange={(event) => handleFieldChange("trainingType", event.target.value)}
              >
                <option value="">Select type (optional)</option>
                {TRAINING_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Level</span>
              <select
                value={form.level}
                onChange={(event) => handleFieldChange("level", event.target.value)}
              >
                <option value="">Select level (optional)</option>
                {TRAINING_LEVELS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Modality</span>
              <select
                value={form.modality}
                onChange={(event) => handleFieldChange("modality", event.target.value)}
              >
                <option value="">Select modality (optional)</option>
                {TRAINING_MODALITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-grid date-hours-grid">
            <label className="form-field">
              <span>Start Date *</span>
              <input
                type="date"
                value={form.startDate}
                onChange={(event) => handleFieldChange("startDate", event.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>End Date *</span>
              <input
                type="date"
                value={form.endDate}
                onChange={(event) => handleFieldChange("endDate", event.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Total Hours *</span>
              <input
                type="number"
                min="1"
                value={form.hours}
                onChange={(event) => handleFieldChange("hours", event.target.value)}
                placeholder="e.g. 12"
                required
              />
            </label>
          </div>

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

          <div className="form-actions">
            <button type="button" className="secondary-btn" onClick={resetForm} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Save Changes" : "Save"}
            </button>
          </div>
        </form>
      </section>

      <section className="training-records">
        <header className="section-header">
          <h2>Submitted Training Records</h2>
          <span className="hint-text">
            Only records marked Rejected can be edited or deleted.
            {hasRejectedRecords ? " Select a rejected entry to make changes." : " Await the review decision before updating."}
          </span>
        </header>

        {loading ? (
          <p className="loading-text">Loading training records...</p>
        ) : records.length === 0 ? (
          <p className="empty-state">No training records submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Title &amp; Provider</th>
                  <th>Details</th>
                  <th>Schedule</th>
                  <th>Hours</th>
                  <th>Evidence</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const statusLabel = record.status || "Pending";
                  const isRejected = statusLabel === "Rejected";
                  const canEdit = isRejected;
                  const canDelete = isRejected;
                  const details = [record.trainingType, record.level, record.modality].filter(Boolean).join(" • ") || "--";

                  return (
                    <tr key={record.id}>
                      <td>
                        <div className="record-details">
                          <strong>{record.title}</strong>
                          <span className="detail-text">{record.provider}</span>
                          {record.reviewerComments && (
                            <span className="detail-text warning">Reviewer notes: {record.reviewerComments}</span>
                          )}
                        </div>
                      </td>
                      <td>{details}</td>
                      <td>{`${formatDate(record.startDate)} - ${formatDate(record.endDate)}`}</td>
                      <td>{record.hours ?? "--"}</td>
                      <td>
                        <EvidenceLinkButton
                          href={record.evidenceLink}
                          onOpen={evidence.openEvidence}
                          className="link"
                          label="View"
                        />
                      </td>
                      <td>
                        <span className={`status-badge small ${statusLabel.toLowerCase()}`}>{statusLabel}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="table-btn"
                          onClick={() => handleEdit(record)}
                          disabled={!canEdit}
                          title={canEdit ? "Edit rejected record" : "Only rejected records can be edited"}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="table-btn danger"
                          onClick={() => handleDelete(record)}
                          disabled={!canDelete || deletingId === record.id}
                          title={canDelete ? "Delete rejected record" : "Only rejected records can be deleted"}
                        >
                          {deletingId === record.id ? "Deleting..." : "Delete"}
                        </button>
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
