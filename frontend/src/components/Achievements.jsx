import "./Achievements.css";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_LEVELS,
  ACHIEVEMENT_ROLES,
  QUARTERS,
  PPST_DOMAINS
} from "../services/achievementsApi";

function formatDate(value) {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_CLASSES = {
  Pending: "status-pending",
  Returned: "status-returned",
  Approved: "status-approved",
  Rejected: "status-rejected"
};

export function AchievementStatusBadge({ status }) {
  if (!status) return null;
  const cls = STATUS_CLASSES[status] || "status-default";
  return <span className={`achievement-status-badge ${cls}`}>{status}</span>;
}

export function AchievementCard({ achievement, onViewDetails, onDelete }) {
  const canEdit = achievement.status === "Rejected";
  const achievementDate = formatDate(achievement.dateOfAchievement);

  return (
    <div className="achievement-card-item">
      <div className="card-header">
        <div>
          <h3>{achievement.title}</h3>
          <p className="meta">
            {achievement.category} • {achievement.level}
          </p>
          <p className="meta">PPST: {achievement.ppstDomain}</p>
          <p className="meta">
            {achievementDate ? `Achieved ${achievementDate}` : "Date not set"}
            {achievement.schoolYear ? ` • SY ${achievement.schoolYear}` : ""}
            {achievement.quarter ? ` • ${achievement.quarter}` : ""}
          </p>
        </div>
        <AchievementStatusBadge status={achievement.status} />
      </div>

      <p className="description">{achievement.shortDescription || "No description provided."}</p>

      <div className="card-actions">
        <button className="ghost-btn" onClick={() => onViewDetails?.()}>View Details</button>
        {canEdit && (
          <Link className="secondary-btn" to={`/achievement/${achievement.id}`}>Edit</Link>
        )}
        {achievement.status === "Rejected" && (
          <button className="danger-btn" onClick={() => onDelete?.(achievement.id)}>Delete</button>
        )}
      </div>
    </div>
  );
}

const initialState = {
  title: "",
  category: "",
  level: "",
  role: "",
  dateOfAchievement: "",
  schoolYear: "",
  quarter: "",
  shortDescription: "",
  detailedNarrative: "",
  ppstDomain: "",
  ppstIndicator: "",
  trainingHours: "",
  issuingOrganization: ""
};

export function AchievementForm({
  defaultValues,
  onSubmit,
  onFilesChange,
  disabled = false,
  submitting = false,
  submitLabel = "Save Achievement"
}) {
  const [form, setForm] = useState(initialState);
  const [files, setFiles] = useState([]);

  useEffect(() => {
    if (!defaultValues) {
      return;
    }

    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) {
        return;
      }

      setForm({
        ...initialState,
        ...defaultValues,
        dateOfAchievement: defaultValues.dateOfAchievement?.slice(0, 10) || ""
      });
      setFiles([]);
    });

    return () => {
      cancelled = true;
    };
  }, [defaultValues]);

  useEffect(() => {
    if (onFilesChange) onFilesChange(files);
  }, [files, onFilesChange]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form, files);
  }

  const isTraining = useMemo(() => form.category === "Training/Seminar", [form.category]);

  return (
    <form className="achievement-form" onSubmit={handleSubmit}>
      <section>
        <h2>Basic Information</h2>
        <div className="form-grid">
          <label>
            Title
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            />
          </label>

          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            >
              <option value="">Select category</option>
              {ACHIEVEMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>

          <label>
            Level
            <select
              name="level"
              value={form.level}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            >
              <option value="">Select level</option>
              {ACHIEVEMENT_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </label>

          <label>
            Role
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            >
              <option value="">Select role</option>
              {ACHIEVEMENT_ROLES.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </label>

          <label>
            Date of Achievement
            <input
              type="date"
              name="dateOfAchievement"
              value={form.dateOfAchievement}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            />
          </label>

          <label>
            School Year
            <input
              type="text"
              name="schoolYear"
              placeholder="2025-2026"
              value={form.schoolYear}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            />
          </label>

          <label>
            Quarter
            <select
              name="quarter"
              value={form.quarter || ""}
              onChange={handleChange}
              disabled={disabled || submitting}
            >
              <option value="">Select quarter</option>
              {QUARTERS.map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section>
        <h2>Description</h2>
        <div className="form-grid">
          <label className="wide">
            Short Description
            <input
              type="text"
              name="shortDescription"
              value={form.shortDescription}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            />
          </label>

          <label className="wide">
            Detailed Narrative
            <textarea
              name="detailedNarrative"
              value={form.detailedNarrative}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            />
          </label>

          <label>
            PPST Domain
            <select
              name="ppstDomain"
              value={form.ppstDomain}
              onChange={handleChange}
              required
              disabled={disabled || submitting}
            >
              <option value="">Select domain</option>
              {PPST_DOMAINS.map((domain) => (
                <option key={domain} value={domain}>{domain}</option>
              ))}
            </select>
          </label>

          <label>
            PPST Indicator (optional)
            <input
              type="text"
              name="ppstIndicator"
              value={form.ppstIndicator || ""}
              onChange={handleChange}
              disabled={disabled || submitting}
            />
          </label>
        </div>
      </section>

      {isTraining && (
        <section>
          <h2>Training Details</h2>
          <div className="form-grid">
            <label>
              Training Hours
              <input
                type="number"
                min="1"
                name="trainingHours"
                value={form.trainingHours || ""}
                onChange={handleChange}
                required
                disabled={disabled || submitting}
              />
            </label>

            <label>
              Issuing Organization
              <input
                type="text"
                name="issuingOrganization"
                value={form.issuingOrganization || ""}
                onChange={handleChange}
                required
                disabled={disabled || submitting}
              />
            </label>
          </div>
        </section>
      )}

      <section>
        <h2>Supporting Files</h2>
        <div className="form-grid">
          <label className="wide">
            Upload Evidence (PDF/Images)
            <input
              type="file"
              multiple
              accept="application/pdf,image/*"
              onChange={(event) => setFiles(Array.from(event.target.files || []))}
              disabled={disabled || submitting}
            />
          </label>
        </div>
      </section>

      <div className="form-actions">
        <button
          type="submit"
          className="primary-btn"
          disabled={submitting || disabled}
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default AchievementCard;
