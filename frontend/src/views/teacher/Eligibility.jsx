import "./Eligibility.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  ELIGIBILITY_TYPES,
  listMyEligibility,
  createEligibility,
  updateEligibility,
  deleteEligibility
} from "../../services/eligibilityApi";

const INITIAL_FORM = {
  eligibilityType: "",
  prcLicenseNumber: "",
  examinationDate: "",
  rating: "",
  evidenceLink: ""
};

function requiresLicense(type) {
  return type === "LET" || type === "RA 1080";
}

export default function Eligibility() {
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
      const res = await listMyEligibility();
      const data = Array.isArray(res.data) ? res.data : [];
      const sorted = data.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setRecords(sorted);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load eligibility records");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm({ ...INITIAL_FORM });
    setEditingId(null);
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validateForm() {
    if (!form.eligibilityType) {
      toast.error("Select an eligibility type");
      return false;
    }

    if (requiresLicense(form.eligibilityType)) {
      if (!form.prcLicenseNumber.trim()) {
        toast.error("PRC license number is required for this eligibility type");
        return false;
      }
    }

    if (!form.examinationDate) {
      toast.error("Date of examination is required");
      return false;
    }

    if (!form.evidenceLink.trim()) {
      toast.error("Evidence link is required");
      return false;
    }

    return true;
  }

  function buildPayload() {
    return {
      eligibilityType: form.eligibilityType,
      prcLicenseNumber: requiresLicense(form.eligibilityType)
        ? form.prcLicenseNumber.trim()
        : form.prcLicenseNumber.trim() || null,
      examinationDate: form.examinationDate,
      rating: form.rating.trim() || null,
      evidenceLink: form.evidenceLink.trim()
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    const payload = buildPayload();

    try {
      if (editingId) {
        await updateEligibility(editingId, payload);
        toast.success("Eligibility record updated.");
      } else {
        await createEligibility(payload);
        toast.success("Eligibility record submitted.");
      }

      resetForm();
      refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to save eligibility record";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(record) {
    setEditingId(record.id);
    setForm({
      eligibilityType: record.eligibilityType,
      prcLicenseNumber: record.prcLicenseNumber || "",
      examinationDate: record.examinationDate || "",
      rating: record.rating || "",
      evidenceLink: record.evidenceLink || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasRejectedRecords = useMemo(
    () => records.some((record) => (record.status || "").toLowerCase() === "rejected"),
    [records]
  );

  async function handleDelete(record) {
    if (deletingId) return;
    const confirmDelete = window.confirm("Delete this eligibility record? This action cannot be undone.");
    if (!confirmDelete) return;

    setDeletingId(record.id);

    try {
      await deleteEligibility(record.id);
      if (editingId === record.id) {
        resetForm();
      }
      toast.success("Eligibility record deleted.");
      await refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to delete eligibility record";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="eligibility-page">
      <header className="eligibility-header">
        <h1>Eligibility Records</h1>
        <p className="subtitle">
          Provide your professional eligibility details for Initial Evaluation. Ensure the details
          match your official PRC or examination documents.
        </p>
      </header>

      <section className="eligibility-form-card">
        <h2>{editingId ? "Edit Eligibility Record" : "Add Eligibility"}</h2>
        <form className="eligibility-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>Eligibility Type *</span>
              <select
                value={form.eligibilityType}
                onChange={(event) => handleChange("eligibilityType", event.target.value)}
                required
              >
                <option value="">Select eligibility</option>
                {ELIGIBILITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>PRC License Number {requiresLicense(form.eligibilityType) ? "*" : ""}</span>
              <input
                type="text"
                value={form.prcLicenseNumber}
                onChange={(event) => handleChange("prcLicenseNumber", event.target.value)}
                placeholder="e.g. 1234567"
                required={requiresLicense(form.eligibilityType)}
              />
            </label>

            <label className="form-field">
              <span>Date of Examination *</span>
              <input
                type="date"
                value={form.examinationDate}
                onChange={(event) => handleChange("examinationDate", event.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Rating (Optional)</span>
              <input
                type="text"
                value={form.rating}
                onChange={(event) => handleChange("rating", event.target.value)}
                placeholder="e.g. 85.60"
              />
            </label>

            <label className="form-field">
              <span>Evidence (Google Drive Link) *</span>
              <input
                type="url"
                value={form.evidenceLink}
                onChange={(event) => handleChange("evidenceLink", event.target.value)}
                placeholder="https://drive.google.com/..."
                required
              />
            </label>
          </div>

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

      <section className="eligibility-records">
        <header className="section-header">
          <h2>Submitted Eligibility Records</h2>
          <span className="hint-text">
            Only records marked Rejected can be edited or deleted.
            {hasRejectedRecords ? " Select a rejected entry to make changes." : " Await the review decision before updating."}
          </span>
        </header>

        {loading ? (
          <p className="loading-text">Loading eligibility records...</p>
        ) : records.length === 0 ? (
          <p className="empty-state">No eligibility records submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Eligibility Type</th>
                  <th>License / Exam Details</th>
                  <th>Evidence</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const statusLabel = record.status || "Pending";
                  const statusClass = statusLabel.toLowerCase();
                  const isRejected = statusClass === "rejected";
                  const canEdit = isRejected;
                  const canDelete = isRejected;

                  return (
                    <tr key={record.id}>
                      <td>{record.eligibilityType}</td>
                      <td>
                        <div className="details-stack">
                          {record.prcLicenseNumber && (
                            <span className="detail">PRC License No.: {record.prcLicenseNumber}</span>
                          )}
                          <span className="detail">
                            Exam Date: {record.examinationDate ? new Date(record.examinationDate).toLocaleDateString() : "Not set"}
                          </span>
                          {record.rating && <span className="detail">Rating: {record.rating}</span>}
                          {record.reviewerComments && (
                            <span className="detail warning">Reviewer notes: {record.reviewerComments}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <EvidenceLinkButton
                          href={record.evidenceLink}
                          onOpen={evidence.openEvidence}
                          className="link"
                          label="View"
                        />
                      </td>
                      <td>
                        <span className={`status-badge small ${statusClass}`}>
                          {statusLabel.toUpperCase()}
                        </span>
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
