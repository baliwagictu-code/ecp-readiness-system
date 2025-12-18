import "./Experience.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  EXPERIENCE_DOCUMENT_TYPES,
  EXPERIENCE_TYPES,
  listMyExperience,
  createExperience,
  updateExperience,
  deleteExperience
} from "../../services/experienceApi";
import {
  POSITION_TITLE_OPTIONS,
  getPositionLabel,
  getPositionCodeFromLabel
} from "../../constants/positionTitles";

const INITIAL_FORM = {
  documentType: "",
  employerName: "",
  positionCode: "",
  experienceType: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  evidenceLink: ""
};

function calculateYears(startDate, endDate, isCurrent) {
  if (!startDate) return null;
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return null;

  const current = new Date();
  let effectiveEnd = current;

  if (!isCurrent && endDate) {
    const parsedEnd = new Date(endDate);
    if (!Number.isNaN(parsedEnd.getTime())) {
      effectiveEnd = parsedEnd;
    }
  }

  if (effectiveEnd < start) {
    return 0;
  }

  const diffMs = effectiveEnd.getTime() - start.getTime();
  const years = diffMs / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 100) / 100;
}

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

export default function Experience() {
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
      const res = await listMyExperience();
      const data = Array.isArray(res.data) ? res.data : [];
      const sorted = data.sort((a, b) => {
        const timeB = new Date(b.startDate || b.createdAt || 0).getTime();
        const timeA = new Date(a.startDate || a.createdAt || 0).getTime();
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
      });
      setRecords(sorted);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load experience records");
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

  function handleCurrentToggle(event) {
    const checked = event.target.checked;
    setForm((prev) => ({
      ...prev,
      isCurrent: checked,
      endDate: checked ? "" : prev.endDate
    }));
  }

  function validateForm() {
    if (!form.documentType) {
      toast.error("Select a document type");
      return false;
    }

    if (!form.employerName.trim()) {
      toast.error("Employer name is required");
      return false;
    }

    if (!form.positionCode) {
      toast.error("Select a position title");
      return false;
    }

    if (!form.experienceType) {
      toast.error("Select an experience type");
      return false;
    }

    if (!form.startDate) {
      toast.error("Start date is required");
      return false;
    }

    if (!form.isCurrent && !form.endDate) {
      toast.error("End date is required unless this is marked as Present");
      return false;
    }

    const start = new Date(form.startDate);
    if (Number.isNaN(start.getTime())) {
      toast.error("Start date is invalid");
      return false;
    }

    if (!form.isCurrent && form.endDate) {
      const end = new Date(form.endDate);
      if (Number.isNaN(end.getTime())) {
        toast.error("End date is invalid");
        return false;
      }
      if (end < start) {
        toast.error("End date cannot be before start date");
        return false;
      }
    }

    if (!form.evidenceLink.trim()) {
      toast.error("Evidence link is required");
      return false;
    }

    return true;
  }

  function buildPayload() {
    return {
      documentType: form.documentType,
      employerName: form.employerName.trim(),
      positionCode: form.positionCode,
      experienceType: form.experienceType,
      startDate: form.startDate,
      endDate: form.isCurrent ? null : form.endDate || null,
      isCurrent: form.isCurrent,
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
        await updateExperience(editingId, payload);
        toast.success("Experience record updated");
      } else {
        await createExperience(payload);
        toast.success("Experience record submitted");
      }

      resetForm();
      refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to save experience record";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(record) {
    setEditingId(record.id);
    const derivedCode = record.positionCode || getPositionCodeFromLabel(record.positionTitle);
    if (!derivedCode) {
      toast.info("Please select the closest position title before saving.");
    }
    setForm({
      documentType: record.documentType || "",
      employerName: record.employerName || "",
      positionCode: derivedCode || "",
      experienceType: record.experienceType || "",
      startDate: record.startDate || "",
      endDate: record.isCurrent ? "" : record.endDate || "",
      isCurrent: Boolean(record.isCurrent),
      evidenceLink: record.evidenceLink || ""
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const calculatedYears = useMemo(
    () => calculateYears(form.startDate, form.endDate, form.isCurrent),
    [form.startDate, form.endDate, form.isCurrent]
  );

  const hasRejectedRecords = useMemo(
    () => records.some((record) => (record.status || "").toLowerCase() === "rejected"),
    [records]
  );

  async function handleDelete(record) {
    if (deletingId) return;
    const confirmDelete = window.confirm("Delete this experience record? This action cannot be undone.");
    if (!confirmDelete) return;

    setDeletingId(record.id);

    try {
      await deleteExperience(record.id);
      if (editingId === record.id) {
        resetForm();
      }
      toast.success("Experience record deleted");
      await refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to delete experience record";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="experience-page">
      <header className="experience-header">
        <h1>Experience Records</h1>
        <p className="subtitle">
          Document your relevant teaching and professional experience. Provide accurate dates and supporting evidence for verification.
        </p>
      </header>

      <section className="experience-form-card">
        <h2>{editingId ? "Edit Experience Record" : "Add Experience"}</h2>
        <form className="experience-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>Document Type *</span>
              <select
                value={form.documentType}
                onChange={(event) => handleFieldChange("documentType", event.target.value)}
                required
              >
                <option value="">Select document type</option>
                {EXPERIENCE_DOCUMENT_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Employer Name *</span>
              <input
                type="text"
                value={form.employerName}
                onChange={(event) => handleFieldChange("employerName", event.target.value)}
                placeholder="e.g. ABC Elementary School"
                required
              />
            </label>

            <label className="form-field">
              <span>Position Title *</span>
              <select
                value={form.positionCode}
                onChange={(event) => handleFieldChange("positionCode", event.target.value)}
                required
              >
                <option value="">Select position title</option>
                {POSITION_TITLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Type of Experience *</span>
              <select
                value={form.experienceType}
                onChange={(event) => handleFieldChange("experienceType", event.target.value)}
                required
              >
                <option value="">Select type</option>
                {EXPERIENCE_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-grid date-grid">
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
              <span>End Date {form.isCurrent ? "(disabled)" : "*"}</span>
              <input
                type="date"
                value={form.endDate}
                onChange={(event) => handleFieldChange("endDate", event.target.value)}
                disabled={form.isCurrent}
                required={!form.isCurrent}
              />
            </label>

            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.isCurrent}
                onChange={handleCurrentToggle}
              />
              <span>Currently employed here</span>
            </label>
          </div>

          <div className="computed-card">
            <p>Years of Experience:</p>
            <strong>{typeof calculatedYears === "number" ? `${calculatedYears.toFixed(2)} years` : "--"}</strong>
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

      <section className="experience-records">
        <header className="section-header">
          <h2>Submitted Experience Records</h2>
          <span className="hint-text">
            Only records marked Rejected can be edited or deleted.
            {hasRejectedRecords ? " Select a rejected entry to make changes." : " Await the review decision before updating."}
          </span>
        </header>

        {loading ? (
          <p className="loading-text">Loading experience records...</p>
        ) : records.length === 0 ? (
          <p className="empty-state">No experience records submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Document Type</th>
                  <th>Employer &amp; Position</th>
                  <th>Duration</th>
                  <th>Years</th>
                  <th>Evidence</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const durationLabel = record.isCurrent
                    ? `${formatDate(record.startDate)} - Present`
                    : `${formatDate(record.startDate)} - ${formatDate(record.endDate)}`;
                  const yearsValue = typeof record.yearsOfExperience === "number"
                    ? record.yearsOfExperience.toFixed(2)
                    : "--";
                  const statusLabel = record.status || "Pending";
                  const normalizedStatus = statusLabel.toLowerCase();
                  const isRejected = normalizedStatus === "rejected";
                  const canEdit = isRejected;
                  const canDelete = isRejected;
                  const positionLabel = record.positionTitle || getPositionLabel(record.positionCode) || "--";
                  const positionDisplay = record.positionCode ? `${positionLabel} (${record.positionCode})` : positionLabel;

                  return (
                    <tr key={record.id}>
                      <td>{record.documentType}</td>
                      <td>
                        <div className="record-details">
                          <strong>{record.employerName}</strong>
                          <span className="detail-text">{positionDisplay}</span>
                          <span className="detail-text">Type: {record.experienceType}</span>
                          {record.reviewerComments && (
                            <span className="detail-text warning">Reviewer notes: {record.reviewerComments}</span>
                          )}
                        </div>
                      </td>
                      <td>{durationLabel}</td>
                      <td>{yearsValue}</td>
                      <td>
                        <EvidenceLinkButton
                          href={record.evidenceLink}
                          onOpen={evidence.openEvidence}
                          className="link"
                          label="View"
                        />
                      </td>
                      <td>
                        <span className={`status-badge small ${normalizedStatus}`}>{statusLabel}</span>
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
