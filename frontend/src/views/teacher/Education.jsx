import "./Education.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  EDUCATION_LEVELS,
  listMyEducation,
  createEducation,
  updateEducation,
  deleteEducation
} from "../../services/educationApi";

const INITIAL_FORM = {
  level: "",
  degreeTitle: "",
  majorSpecialization: "",
  school: "",
  isCompleted: true,
  yearGraduated: "",
  unitsEarned: "",
  lastTermAttended: "",
  evidenceLink: ""
};

export default function Education() {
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
      const res = await listMyEducation();
      const data = Array.isArray(res.data) ? res.data : [];
      const sorted = data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setRecords(sorted);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load education records");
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

  function handleCompletedChange(value) {
    handleChange("isCompleted", value === "yes");
    if (value === "yes") {
      handleChange("unitsEarned", "");
    } else {
      handleChange("yearGraduated", "");
    }
  }

  function validateForm() {
    if (!form.level) {
      toast.error("Select an educational level");
      return false;
    }

    if (!form.degreeTitle.trim()) {
      toast.error("Degree title is required");
      return false;
    }

    if (!form.school.trim()) {
      toast.error("School or institution is required");
      return false;
    }

    if (form.isCompleted) {
      if (!String(form.yearGraduated).trim()) {
        toast.error("Year graduated is required for completed degrees");
        return false;
      }
    } else {
      if (form.unitsEarned === "" || Number.isNaN(Number(form.unitsEarned))) {
        toast.error("Units earned is required for in-progress degrees");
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
    const trimmedMajor = form.majorSpecialization.trim();
    const trimmedLastTerm = form.lastTermAttended.trim();

    return {
      level: form.level,
      degreeTitle: form.degreeTitle.trim(),
      majorSpecialization: trimmedMajor ? trimmedMajor : null,
      school: form.school.trim(),
      isCompleted: form.isCompleted,
      yearGraduated: form.isCompleted ? String(form.yearGraduated).trim() : null,
      unitsEarned: form.isCompleted ? null : Number(form.unitsEarned),
      lastTermAttended: trimmedLastTerm ? trimmedLastTerm : null,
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
        await updateEducation(editingId, payload);
        toast.success("Education record updated.");
      } else {
        await createEducation(payload);
        toast.success("Education record submitted.");
      }

      resetForm();
      refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to save education record";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(record) {
    setEditingId(record.id);
    setForm({
      level: record.level,
      degreeTitle: record.degreeTitle,
      majorSpecialization: record.majorSpecialization || "",
      school: record.school,
      isCompleted: Boolean(record.isCompleted),
      yearGraduated: record.isCompleted && record.yearGraduated ? String(record.yearGraduated) : "",
      unitsEarned: !record.isCompleted && record.unitsEarned != null ? String(record.unitsEarned) : "",
      lastTermAttended: record.lastTermAttended || "",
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
    const confirmDelete = window.confirm("Delete this education record? This action cannot be undone.");
    if (!confirmDelete) return;

    setDeletingId(record.id);

    try {
      await deleteEducation(record.id);
      if (editingId === record.id) {
        resetForm();
      }
      toast.success("Education record deleted.");
      await refreshRecords();
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || "Failed to delete education record";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="education-page">
      <header className="education-header">
        <h1>Education Records</h1>
        <p className="subtitle">
          Submit your academic credentials for the Initial Evaluation. Please ensure the
          information matches your official documents.
        </p>
      </header>

      <section className="education-form-card">
        <h2>{editingId ? "Edit Education Record" : "Add Education"}</h2>
        <form className="education-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>Educational Level *</span>
              <select
                value={form.level}
                onChange={(event) => handleChange("level", event.target.value)}
                required
              >
                <option value="">Select level</option>
                {EDUCATION_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Degree Title *</span>
              <input
                type="text"
                value={form.degreeTitle}
                onChange={(event) => handleChange("degreeTitle", event.target.value)}
                placeholder="e.g. BSED English, MAEd"
                required
              />
            </label>

            <label className="form-field">
              <span>Major / Specialization</span>
              <input
                type="text"
                value={form.majorSpecialization}
                onChange={(event) => handleChange("majorSpecialization", event.target.value)}
                placeholder="Optional"
              />
            </label>

            <label className="form-field">
              <span>School / Institution *</span>
              <input
                type="text"
                value={form.school}
                onChange={(event) => handleChange("school", event.target.value)}
                placeholder="e.g. Quezon National High School"
                required
              />
            </label>
          </div>

          <div className="form-radio-group">
            <span>Completed? *</span>
            <label>
              <input
                type="radio"
                name="isCompleted"
                value="yes"
                checked={form.isCompleted}
                onChange={(event) => handleCompletedChange(event.target.value)}
              />
              Yes
            </label>
            <label>
              <input
                type="radio"
                name="isCompleted"
                value="no"
                checked={!form.isCompleted}
                onChange={(event) => handleCompletedChange(event.target.value)}
              />
              No
            </label>
          </div>

          {form.isCompleted ? (
            <div className="form-grid">
              <label className="form-field">
                <span>Year Graduated *</span>
                <input
                  type="number"
                  min="1950"
                  max="2100"
                  value={form.yearGraduated}
                  onChange={(event) => handleChange("yearGraduated", event.target.value)}
                  placeholder="e.g. 2023"
                  required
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
          ) : (
            <div className="form-grid">
              <label className="form-field">
                <span>Units Earned *</span>
                <input
                  type="number"
                  min="0"
                  value={form.unitsEarned}
                  onChange={(event) => handleChange("unitsEarned", event.target.value)}
                  placeholder="e.g. 18"
                  required
                />
              </label>

              <label className="form-field">
                <span>Last Term Attended</span>
                <input
                  type="text"
                  value={form.lastTermAttended}
                  onChange={(event) => handleChange("lastTermAttended", event.target.value)}
                  placeholder="e.g. 1st Sem SY 2024-2025"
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
          )}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={resetForm}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={submitting}>
              {submitting ? "Saving..." : editingId ? "Save Changes" : "Save"}
            </button>
          </div>
        </form>
      </section>

      <section className="education-records">
        <header className="section-header">
          <h2>Submitted Education Records</h2>
          <span className="hint-text">
            Only records marked Rejected can be edited or deleted.
            {hasRejectedRecords ? " Select a rejected entry to make changes." : " Await the review decision before updating."}
          </span>
        </header>

        {loading ? (
          <p className="loading-text">Loading education records...</p>
        ) : records.length === 0 ? (
          <p className="empty-state">No education records submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Educational Level</th>
                  <th>Degree &amp; Details</th>
                  <th>School</th>
                  <th>Completion</th>
                  <th>Evidence</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const statusLabel = record.status || "Pending";
                  const normalizedStatus = statusLabel.toLowerCase();
                  const isRejected = normalizedStatus === "rejected";
                  const canEdit = isRejected;
                  const canDelete = isRejected;
                  const completionText = record.isCompleted
                    ? `Completed ${record.yearGraduated || "(Year not set)"}`
                    : `${record.unitsEarned ?? 0} unit(s) earned`;

                  return (
                    <tr key={record.id}>
                      <td>{record.level}</td>
                      <td>
                        <div className="degree-details">
                          <strong>{record.degreeTitle}</strong>
                          {record.majorSpecialization && (
                            <span className="detail-text">Major: {record.majorSpecialization}</span>
                          )}
                          {record.lastTermAttended && !record.isCompleted && (
                            <span className="detail-text">Last Term: {record.lastTermAttended}</span>
                          )}
                          {record.reviewerComments && (
                            <span className="detail-text warning">Reviewer notes: {record.reviewerComments}</span>
                          )}
                        </div>
                      </td>
                      <td>{record.school}</td>
                      <td>{completionText}</td>
                      <td>
                        <EvidenceLinkButton
                          href={record.evidenceLink}
                          onOpen={evidence.openEvidence}
                          className="link"
                          label="View"
                        />
                      </td>
                      <td>
                        <span className={`status-badge small ${normalizedStatus || "pending"}`}>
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
