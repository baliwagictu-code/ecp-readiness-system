import "./Achievements.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_LEVELS,
  createAchievement,
  listMyAchievements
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
  const [form, setForm] = useState(INITIAL_FORM);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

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
      loadAchievements();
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

  return (
    <div className="achievement-page">
      <div className="achievement-card">
        <h1 className="achievement-title">Add Achievement</h1>
        <p className="achievement-hint">
          Log recognitions, research outputs, innovations, and other accomplishments that support your promotion.
        </p>

        <form className="achievement-form" onSubmit={handleSubmit}>
          <label className="form-control">
            <span>Category <span className="required">*</span></span>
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
            <label className="form-control">
              <span>Specify Category <span className="required">*</span></span>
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

          <label className="form-control">
            <span>Title / Description <span className="required">*</span></span>
            <textarea
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Example: Division Outstanding Teacher Award"
              rows={3}
              required
            />
          </label>

          <label className="form-control">
            <span>Year <span className="required">*</span></span>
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

          <label className="form-control">
            <span>Role / Contribution</span>
            <textarea
              name="roleContribution"
              value={form.roleContribution}
              onChange={handleChange}
              placeholder="Example: Mentored 5 beginning teachers"
              rows={3}
            />
          </label>

          <label className="form-control">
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

          <label className="form-control">
            <span>Evidence (Google Drive Link) <span className="required">*</span></span>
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

          <div className="form-actions">
            <button type="button" className="secondary-btn" onClick={resetForm} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>

      <div className="achievement-card">
        <h2 className="achievement-title">Submitted Achievements</h2>
        {loading ? (
          <p>Loading submissions…</p>
        ) : resolvedAchievements.length === 0 ? (
          <p className="empty-state">No achievements submitted yet.</p>
        ) : (
          <div className="achievement-table-wrapper">
            <table className="achievement-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Title / Description</th>
                  <th>Year</th>
                  <th>Level</th>
                  <th>Status</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {resolvedAchievements.map((achievement) => (
                  <tr key={achievement.id}>
                    <td>{achievement.categoryLabel}</td>
                    <td>{achievement.title}</td>
                    <td>{achievement.year}</td>
                    <td>{achievement.level || "--"}</td>
                    <td>
                      <span className={`status-pill status-${(achievement.status || "pending").toLowerCase()}`}>
                        {(achievement.status || "Pending").toUpperCase()}
                      </span>
                      {achievement.reviewerComments && (
                        <div className="review-note">Notes: {achievement.reviewerComments}</div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => window.open(achievement.evidenceLink, "_blank", "noopener")}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
