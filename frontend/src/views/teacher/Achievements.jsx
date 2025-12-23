import "./Achievements.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_LEVELS,
  createAchievement,
  listMyAchievements,
  deleteAchievement
} from "../../services/achievementsApi";

const INITIAL_FORM = {
  category: "",
  otherCategoryDetail: "",
  title: "",
  year: new Date().getFullYear(),
  roleContribution: "",
  level: "",
  evidenceLink: ""
};

const OTHER_CATEGORY = "Others (Specify)";

export default function Achievements() {
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    loadAchievements();
  }, []);

  async function loadAchievements() {
    setLoading(true);
    try {
      const { data } = await listMyAchievements();
      setAchievements(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to load achievements";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function resetForm() {
    setForm({ ...INITIAL_FORM, year: new Date().getFullYear() });
  }

  function validateForm() {
    if (!form.category) {
      toast.error("Please select a category.");
      return false;
    }

    if (form.category === OTHER_CATEGORY && !form.otherCategoryDetail.trim()) {
      toast.error("Please specify the category details.");
      return false;
    }

    if (!form.title.trim()) {
      toast.error("Title / Description is required.");
      return false;
    }

    const numericYear = Number(form.year);
    if (!numericYear || Number.isNaN(numericYear) || numericYear < 1900 || numericYear > new Date().getFullYear() + 1) {
      toast.error("Please enter a valid year (e.g., 2023).");
      return false;
    }

    if (!form.evidenceLink.trim()) {
      toast.error("Evidence link is required.");
      return false;
    }

    if (!/^https?:\/\//i.test(form.evidenceLink.trim())) {
      toast.error("Evidence link must start with http:// or https://");
      return false;
    }

    return true;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        year: Number(form.year)
      };

      await createAchievement(payload);
      toast.success("Achievement saved");
      resetForm();
      await loadAchievements();
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to save achievement";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const resolvedAchievements = useMemo(() => {
    return achievements.map((item) => ({
      ...item,
      categoryLabel:
        item.category === OTHER_CATEGORY && item.otherCategoryDetail
          ? `${item.category} – ${item.otherCategoryDetail}`
          : item.category
    }));
  }, [achievements]);

  const hasRejectedRecords = useMemo(
    () => resolvedAchievements.some((item) => item.status === "Rejected"),
    [resolvedAchievements]
  );

  async function handleDelete(id) {
    if (!id || deletingId) return;
    const confirmed = window.confirm("Delete this achievement? This action cannot be undone.");
    if (!confirmed) return;

    try {
      setDeletingId(id);
      await deleteAchievement(id);
      toast.success("Achievement deleted");
      await loadAchievements();
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to delete achievement";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="achievement-page">
      <header className="achievement-header">
        <div className="title-row">
          <h1>Achievement</h1>
          <span className="optional-pill">Optional</span>
        </div>
        <p className="subtitle">
          Log recognitions, research outputs, innovations, and other accomplishments that support your promotion.
          Provide a Google Drive link for each item.
        </p>
      </header>

      <section className="achievement-form-card">
        <h2>Add Achievement</h2>
        <p className="section-hint">These entries are optional but help strengthen your Initial Evaluation.</p>

        <form className="achievement-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field">
              <span>Category *</span>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                {ACHIEVEMENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>

            {form.category === OTHER_CATEGORY && (
              <label className="form-field">
                <span>Specify Category *</span>
                <input
                  type="text"
                  name="otherCategoryDetail"
                  value={form.otherCategoryDetail}
                  onChange={handleChange}
                  placeholder="Describe the category"
                  required
                />
              </label>
            )}

            <label className="form-field">
              <span>Title / Description *</span>
              <textarea
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Division Outstanding Teacher Award"
                rows={3}
                required
              />
            </label>

            <label className="form-field">
              <span>Year *</span>
              <input
                type="number"
                name="year"
                min="1900"
                max={new Date().getFullYear() + 1}
                value={form.year}
                onChange={handleChange}
                placeholder="2023"
                required
              />
            </label>

            <label className="form-field">
              <span>Role / Contribution</span>
              <textarea
                name="roleContribution"
                value={form.roleContribution}
                onChange={handleChange}
                placeholder="Example: Mentored 5 beginning teachers"
                rows={3}
              />
            </label>

            <label className="form-field">
              <span>Level</span>
              <select
                name="level"
                value={form.level}
                onChange={handleChange}
              >
                <option value="">Select level (optional)</option>
                {ACHIEVEMENT_LEVELS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Evidence (Google Drive Link) *</span>
              <input
                type="url"
                name="evidenceLink"
                value={form.evidenceLink}
                onChange={handleChange}
                placeholder="https://drive.google.com/..."
                required
              />
              <small className="field-hint">
                Examples: award certificate, research output, innovation photos, coaching logs, or LAC session documents.
              </small>
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="secondary-btn" onClick={resetForm} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </section>

      <section className="achievement-records">
        <div className="section-header">
          <div>
            <h2>Submitted Achievements</h2>
            <p className="hint-text">
              Only rejected entries can be deleted. Use View Details to see reviewer notes.
            </p>
          </div>
          {hasRejectedRecords && <span className="badge warning">Action needed</span>}
        </div>

        {loading ? (
          <p className="loading-text">Loading submissions…</p>
        ) : resolvedAchievements.length === 0 ? (
          <p className="empty-state">No achievements submitted yet.</p>
        ) : (
          <div className="records-table-wrapper">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Title / Description</th>
                  <th>Year</th>
                  <th>Level</th>
                  <th>Status</th>
                  <th>Evidence</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resolvedAchievements.map((achievement) => {
                  const statusLabel = achievement.status || "Pending";
                  const isRejected = statusLabel === "Rejected";

                  return (
                    <tr key={achievement.id}>
                      <td>{achievement.categoryLabel}</td>
                      <td>{achievement.title}</td>
                      <td>{achievement.year}</td>
                      <td>{achievement.level || "--"}</td>
                      <td>
                        <span className={`status-badge small ${`status-${statusLabel.toLowerCase()}`}`}>
                          {statusLabel.toUpperCase()}
                        </span>
                        {achievement.reviewerComments && (
                          <div className="review-note">Notes: {achievement.reviewerComments}</div>
                        )}
                      </td>
                      <td>
                        <EvidenceLinkButton
                          href={achievement.evidenceLink}
                          onOpen={evidence.openEvidence}
                          label="View"
                        />
                      </td>
                      <td>
                        <div className="achievement-actions">
                          <Link className="table-btn" to={`/achievements/${achievement.id}`}>
                            View Details
                          </Link>
                          {isRejected && (
                            <button
                              type="button"
                              className="table-btn danger"
                              onClick={() => handleDelete(achievement.id)}
                              disabled={deletingId === achievement.id}
                            >
                              {deletingId === achievement.id ? "Deleting..." : "Delete"}
                            </button>
                          )}
                        </div>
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
