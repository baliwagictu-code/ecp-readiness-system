import { useEffect, useMemo, useState } from "react";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_LEVELS,
  ACHIEVEMENT_ROLES,
  QUARTERS,
  PPST_DOMAINS
} from "../../services/achievementsApi";

import "./AchievementForm.css";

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

export default function AchievementForm({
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

      {!disabled && (
        <section>
          <h2>Evidence Upload</h2>
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => setFiles(Array.from(e.target.files))}
            disabled={submitting}
          />
        </section>
      )}

      {!disabled && (
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
}
