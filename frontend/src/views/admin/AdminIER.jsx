import "./AdminIER.css";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  listIER,
  getIER,
  deleteIER,
  setIERRemark
} from "../../services/ierApi";
<<<<<<< HEAD
import { listPositions } from "../../services/positionsApi";
=======
import {
  getPositionCodeFromLabel,
  getPositionLabel
} from "../../constants/positionTitles";
import {
  getGradeLevelLabel,
  getGradeLevelCodeFromLabel
} from "../../constants/gradeLevels";
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

function formatDate(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString();
}

const REMARK_LABELS = {
  pending: "Pending",
  qualified: "Qualified",
  disqualified: "Disqualified"
};

function formatApplicantName(teacher) {
  if (!teacher) return "--";
  if (teacher.fullName) return teacher.fullName;
  if (teacher.name) return teacher.name;
  const parts = [teacher.firstName, teacher.middleName, teacher.lastName].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return teacher.email || "--";
}

function derivePerformanceLabel(statusText) {
  if (!statusText) return "Not evaluated";
  const lower = statusText.toLowerCase();
  if (lower.includes("not evaluated")) return "Not evaluated";
  if (lower.includes("met")) return "Met";
  const match = statusText.match(/([0-9]+(?:\.[0-9]+)?)/);
  if (match) {
    const rating = Number(match[1]);
    if (Number.isFinite(rating)) {
      return rating >= 2.5 ? "Met" : "Did not Meet";
    }
  }
  return "Did not Meet";
}

function calculateExperienceYears(record) {
  if (!record || !record.startDate) return 0;
  const start = new Date(record.startDate);
  const rawEnd = record.isCurrent ? new Date() : record.endDate ? new Date(record.endDate) : null;
  if (Number.isNaN(start.getTime())) return 0;
  const endValid = rawEnd && !Number.isNaN(rawEnd.getTime()) ? rawEnd : new Date();
  if (endValid < start) return 0;
  const diffMs = endValid.getTime() - start.getTime();
  return diffMs / (1000 * 60 * 60 * 24 * 365.25);
}

export default function AdminIER() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    category: "all",
    year: "all"
  });
  const [detailModal, setDetailModal] = useState(null);
  const [remarkUpdatingId, setRemarkUpdatingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
<<<<<<< HEAD
  const [positionOptions, setPositionOptions] = useState([]);
  const [positionOptionsLoading, setPositionOptionsLoading] = useState(false);
=======
  const evidence = useEvidenceViewer();

  function formatPosition(label, code) {
    const resolvedLabel = getPositionLabel(code) || label || "--";
    return code ? `${resolvedLabel} (${code})` : resolvedLabel;
  }

  function formatGradeLevel(label, code) {
    const resolvedCode = code || getGradeLevelCodeFromLabel(label);
    if (resolvedCode) {
      return resolvedCode;
    }
    return label || "--";
  }

  function getTargetPositionDisplay(entry) {
    if (!entry) {
      return "Unspecified Position";
    }
    const code = entry.targetPositionCode || getPositionCodeFromLabel(entry.targetPosition);
    if (code) {
      return formatPosition(entry.targetPosition, code);
    }
    return entry.targetPosition || "Unspecified Position";
  }

  function getAnnouncementDisplay(entry) {
    if (!entry) return "No announcement title";
    const title = (entry.announcementTitle || entry.announcement?.title || "").trim();
    return title || "No announcement title";
  }

  function getEntryCategory(entry) {
    if (!entry) {
      return {
        key: "UNC::UNC",
        label: "Uncategorized",
        gradeCode: "UNC",
        gradeLabel: "Uncategorized",
        positionCode: "UNC",
        positionDisplay: "Unspecified Position"
      };
    }

    const gradeCode = (entry.gradeLevelCode || getGradeLevelCodeFromLabel(entry.gradeLevel) || "UNC").toUpperCase();
    const gradeLabel = getGradeLevelLabel(gradeCode) || entry.gradeLevel || "Unspecified Grade";
    const positionCode = (entry.targetPositionCode || getPositionCodeFromLabel(entry.targetPosition) || "UNC").toUpperCase();
    const basePositionLabel = getPositionLabel(positionCode) || entry.targetPosition || "Unspecified Position";
    const positionDisplay = positionCode && basePositionLabel ? `${basePositionLabel} (${positionCode})` : basePositionLabel;

    return {
      key: `${gradeCode}::${positionCode}`,
      label: `${gradeLabel} • ${positionDisplay}`,
      gradeCode,
      gradeLabel,
      positionCode,
      positionDisplay
    };
  }
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

  useEffect(() => {
    loadEntries();
  }, []);

  useEffect(() => {
    async function loadPositionOptions() {
      try {
        setPositionOptionsLoading(true);
        const response = await listPositions();
        const data = Array.isArray(response.data) ? response.data : [];
        setPositionOptions(data);
      } catch (error) {
        console.error("positions list", error);
        const message = error?.response?.data?.message || "Failed to load positions";
        toast.error(message);
      } finally {
        setPositionOptionsLoading(false);
      }
    }

    loadPositionOptions();
  }, []);

  async function loadEntries() {
    try {
      setLoading(true);
      const response = await listIER();
      const data = Array.isArray(response.data) ? response.data : [];
      setEntries(data);
    } catch (error) {
      console.error("ier list", error);
      const message = error?.response?.data?.message || "Failed to load IER entries";
      toast.error(message);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

<<<<<<< HEAD
  const legacyPositions = useMemo(() => {
    const set = new Set();
    entries.forEach((entry) => {
      if (!entry.positionId && entry.targetPosition) {
        set.add(entry.targetPosition);
=======
  const enhancedEntries = useMemo(
    () => entries.map((entry) => ({ ...entry, category: getEntryCategory(entry) })),
    [entries]
  );

  const categoryOptions = useMemo(() => {
    const map = new Map();
    enhancedEntries.forEach((entry) => {
      if (entry.category) {
        map.set(entry.category.key, entry.category.label);
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      }
    });

    return Array.from(map.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([value, label]) => ({ value, label }));
  }, [enhancedEntries]);

  const years = useMemo(() => {
    const set = new Set();
    entries.forEach((entry) => {
      if (entry.applicationYear) {
        set.add(entry.applicationYear);
      }
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return enhancedEntries.filter((entry) => {
      if (filters.status !== "all" && entry.remarkStatus !== filters.status) {
        return false;
      }

<<<<<<< HEAD
      if (filters.position !== "all") {
        const selected = filters.position;
        const numericId = Number(selected);
        if (!Number.isNaN(numericId) && selected) {
          const entryPositionId = entry.positionId || entry.position?.id;
          if (entryPositionId !== numericId) {
            return false;
          }
        } else if ((entry.targetPosition || "").toLowerCase() !== selected.toLowerCase()) {
=======
      if (filters.category !== "all") {
        if (!entry.category || entry.category.key !== filters.category) {
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          return false;
        }
      }

      if (filters.year !== "all") {
        if (String(entry.applicationYear) !== String(filters.year)) {
          return false;
        }
      }

      if (!query) {
        return true;
      }

      const haystack = [
        entry.applicationCode,
        entry.gradeLevel,
        entry.targetPosition,
        entry.targetPositionCode,
        entry.teacher?.email,
        entry.announcementTitle,
        entry.announcement?.title,
        entry.category?.label
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [enhancedEntries, filters]);

  const groupedEntries = useMemo(() => {
<<<<<<< HEAD
    const map = new Map();

    filteredEntries.forEach((entry) => {
      const positionRecord = entry.position || null;
      const label = positionRecord
        ? `${positionRecord.title}${positionRecord.code ? ` (${positionRecord.code})` : ""}`
        : entry.targetPosition || "Unspecified Position";
      const key = positionRecord ? `position-${positionRecord.id}` : `legacy-${label.toLowerCase()}`;
      const order = positionRecord?.displayOrder ?? 9999;

      if (!map.has(key)) {
        map.set(key, { key, label, order, items: [] });
      }

      map.get(key).items.push(entry);
    });

    return Array.from(map.values())
      .map((group) => ({
        ...group,
        items: [...group.items].sort((a, b) => {
          if (a.applicationYear !== b.applicationYear) {
            return b.applicationYear - a.applicationYear;
          }
          return a.sequenceNumber - b.sequenceNumber;
        })
      }))
      .sort((a, b) => {
        if (a.order !== b.order) {
          return a.order - b.order;
        }
        return a.label.localeCompare(b.label);
=======
    const groups = new Map();

    filteredEntries.forEach((entry) => {
      const categoryKey = entry.category?.key || "UNCATEGORIZED";
      const categoryLabel = entry.category?.label || "Uncategorized";

      if (!groups.has(categoryKey)) {
        groups.set(categoryKey, { label: categoryLabel, items: [] });
      }

      groups.get(categoryKey).items.push(entry);
    });

    return Array.from(groups.entries())
      .sort((a, b) => a[1].label.localeCompare(b[1].label))
      .map(([key, group]) => {
        const sortedItems = [...group.items].sort((a, b) => {
          if (a.applicationYear !== b.applicationYear) {
            return (b.applicationYear || 0) - (a.applicationYear || 0);
          }
          return (a.sequenceNumber || 0) - (b.sequenceNumber || 0);
        });

        const announcementTitles = Array.from(
          new Set(
            sortedItems
              .map((item) => (item.announcementTitle || item.announcement?.title || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b));

        return { key, display: group.label, items: sortedItems, announcementTitles };
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      });
  }, [filteredEntries]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  async function openDetail(entry) {
    setDetailModal({ loading: true, data: null, entryId: entry.id });
    try {
      const response = await getIER(entry.id);
      setDetailModal({ loading: false, data: response.data, entryId: entry.id });
    } catch (error) {
      console.error("ier detail", error);
      const message = error?.response?.data?.message || "Failed to load details";
      toast.error(message);
      setDetailModal(null);
    }
  }

  function closeDetailModal() {
    setDetailModal(null);
  }

  async function handleRemark(entry, status) {
    if (!entry || !status) return;
    if (remarkUpdatingId) return;

    let note = null;
    if (status !== "pending") {
      const input = window.prompt(`Add a note for marking as ${status.toUpperCase()} (optional):`);
      note = input ? input.trim() : null;
    }

    setRemarkUpdatingId(entry.id);
    try {
      await setIERRemark(entry.id, { status, note });
      toast.success(`Remark updated to ${status.toUpperCase()}`);
      await loadEntries();
    } catch (error) {
      console.error("ier remark", error);
      const message = error?.response?.data?.message || "Failed to update remark";
      toast.error(message);
    } finally {
      setRemarkUpdatingId(null);
    }
  }

  async function handleRemove(entry) {
    if (!entry) return;
    if (removingId) return;

    const confirmed = window.confirm(
      `Remove ${entry.teacher?.email || "this teacher"} from the IER?`
    );

    if (!confirmed) {
      return;
    }

    setRemovingId(entry.id);
    try {
      await deleteIER(entry.id);
      toast.success("Teacher removed from IER");
      await loadEntries();
    } catch (error) {
      console.error("ier remove", error);
      const message = error?.response?.data?.message || "Failed to remove entry";
      toast.error(message);
    } finally {
      setRemovingId(null);
    }
  }

  function sanitizeFilename(value) {
    const safe = (value || "all").toString().toLowerCase();
    const slug = safe
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/-+/g, "-")
      .replace(/(^-|-$)/g, "");
    return slug || "all";
  }

  function buildExportRows(entriesToExport) {
    const rows = [];
    const items = Array.isArray(entriesToExport) ? entriesToExport : [];

    items.forEach((entry, index) => {
      const educationSummary = entry.selectedEducation
        ? `${entry.selectedEducation.level || ""} ${entry.selectedEducation.degreeTitle || ""}`.trim()
        : "";
      const trainingTitle = entry.selectedTraining?.title || "";
      const trainingHours = entry.selectedTraining?.hours != null ? Number(entry.selectedTraining.hours) : "";
      const experienceTitle = entry.selectedExperience
        ? formatPosition(entry.selectedExperience.positionTitle, entry.selectedExperience.positionCode)
        : "";
      const experienceYears = entry.selectedExperience
        ? calculateExperienceYears(entry.selectedExperience).toFixed(2)
        : "";
      const eligibilitySummary = entry.selectedEligibility?.eligibilityType || "";
      const performance = derivePerformanceLabel(entry.performanceStatus);
      const remark = entry.remarkStatus === "pending" ? "" : (REMARK_LABELS[entry.remarkStatus] || entry.remarkStatus || "");

      rows.push({
        no: index + 1,
        code: entry.applicationCode || "",
        name: formatApplicantName(entry.teacher),
        education: educationSummary,
        training: trainingTitle,
        hours: trainingHours,
        experience: experienceTitle,
        years: experienceYears,
        eligibility: eligibilitySummary,
        performance,
        remark
      });
    });

    return rows;
  }

  function exportEntriesToCsv(entriesToExport, label = "all") {
    const rows = buildExportRows(entriesToExport);
    if (rows.length === 0) {
      toast.info("No records to export for this table.");
      return;
    }
    const header = [
      "No.",
      "Application Code",
      "Name of Applicant",
      "Education",
      "Training",
      "Hours",
      "Experience",
      "Years",
      "Eligibility",
      "Performance",
      "Remark"
    ];

    const escape = (value) => {
      if (value == null) return "";
      const str = String(value);
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [header.join(",")];
    rows.forEach((row) => {
      lines.push([
        row.no,
        row.code,
        row.name,
        row.education,
        row.training,
        row.hours,
        row.experience,
        row.years,
        row.eligibility,
        row.performance,
        row.remark
      ].map(escape).join(","));
    });

    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ier-export-${sanitizeFilename(label)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportToCsv() {
    const allEntries = groupedEntries.flatMap((group) => group.items);
    exportEntriesToCsv(allEntries, "all-filtered");
  }

  return (
    <div className="ier-admin-container">
      <header className="ier-header">
        <h1>Initial Evaluation Result</h1>
        <p>Manage teachers who are queued for the Initial Evaluation Result (IER) listing.</p>
      </header>

      <div className="ier-filters">
        <input
          type="text"
          className="ier-search"
          placeholder="Search by email, code, or category"
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />

        <button type="button" className="ier-outline-btn" onClick={exportToCsv}>
          Export to Excel
        </button>

        <select
          className="ier-select"
<<<<<<< HEAD
          value={filters.position}
          onChange={(event) => updateFilter("position", event.target.value)}
          disabled={positionOptionsLoading && !positionOptions.length}
        >
          <option value="all">All Positions</option>
          {positionOptions.map((position) => (
            <option key={position.id} value={String(position.id)}>
              {position.title}{position.code ? ` (${position.code})` : ""}
            </option>
          ))}
          {legacyPositions.map((label) => (
            <option key={`legacy-${label}`} value={label}>
              {label} (legacy)
            </option>
=======
          value={filters.category}
          onChange={(event) => updateFilter("category", event.target.value)}
        >
          <option value="all">All Categories</option>
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          ))}
        </select>

        <select
          className="ier-select"
          value={filters.year}
          onChange={(event) => updateFilter("year", event.target.value)}
        >
          <option value="all">All Years</option>
          {years.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <div className="ier-status-filters">
          {[
            { key: "all", label: "All" },
            { key: "pending", label: "Pending" },
            { key: "qualified", label: "Qualified" },
            { key: "disqualified", label: "Disqualified" }
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              className={`ier-status-btn ${filters.status === option.key ? "active" : ""}`}
              onClick={() => updateFilter("status", option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

<<<<<<< HEAD
      <div className="ier-summary">
        {loading ? (
          <p>Loading IER entries...</p>
        ) : entriesCount === 0 ? (
          <p>No teachers are currently listed in the IER.</p>
        ) : (
          <p>{entriesCount} teacher{entriesCount === 1 ? "" : "s"} match the selected filters.</p>
        )}
      </div>

      {!loading && groupedEntries.map((group) => (
        <section key={group.key} className="ier-section">
          <header className="ier-section-header">
            <h2>{group.label}</h2>
            <span>{group.items.length} teacher{group.items.length === 1 ? "" : "s"}</span>
=======
      {!loading && groupedEntries.map(({ key, display, items, announcementTitles }) => (
        <section key={key} className="ier-section">
          <header className="ier-section-header">
            <div className="ier-section-heading">
              <div className="ier-section-titles">
                {announcementTitles && announcementTitles.length
                  ? `Title: ${announcementTitles.join(", ")}`
                  : "Title: None"}
              </div>
              <h2 className="ier-section-category">{display}</h2>
              <span className="ier-section-count">{items.length} teacher{items.length === 1 ? "" : "s"}</span>
            </div>
            <div className="ier-section-meta">
              {(() => {
                const announcementLabel = announcementTitles?.length ? announcementTitles.join(" ") : (display || key);
                return (
                  <button
                    type="button"
                    className="ier-outline-btn"
                    onClick={() => exportEntriesToCsv(items, announcementLabel)}
                  >
                    Export table
                  </button>
                );
              })()}
            </div>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          </header>

          <div className="ier-table-wrapper">
            <table className="ier-table">
              <thead>
                <tr>
                  <th>Application Code</th>
                  <th>Name of Applicant</th>
                  <th>Education</th>
                  <th>Training (Title / Hours)</th>
                  <th>Experience (Details / Years)</th>
                  <th>Eligibility</th>
                  <th>Performance</th>
                  <th>Remark</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((entry) => {
                  const remarkStatus = entry.remarkStatus || "pending";
                  const educationSummary = entry.selectedEducation
                    ? `${entry.selectedEducation.level || ""} ${entry.selectedEducation.degreeTitle || ""}`.trim()
                    : "--";
                  const trainingSummary = entry.selectedTraining
                    ? `${entry.selectedTraining.title || "--"}`
                    : "--";
                  const experienceSummary = entry.selectedExperience
                    ? formatPosition(entry.selectedExperience.positionTitle, entry.selectedExperience.positionCode)
                    : "--";
                  const eligibilitySummary = entry.selectedEligibility?.eligibilityType || "--";

                  return (
                    <tr key={entry.id}>
                      <td>{entry.applicationCode}</td>
                      <td>
                        <div className="ier-cell-strong">{formatApplicantName(entry.teacher)}</div>
                        <small>{entry.teacher?.email || `ID: ${entry.teacherId}`}</small>
                      </td>
                      <td>{educationSummary}</td>
                      <td>
                        <div className="ier-cell-strong">{trainingSummary}</div>
                        {entry.selectedTraining?.hours != null && (
                          <small>{Number(entry.selectedTraining.hours)} hrs</small>
                        )}
                      </td>
                      <td>
                        <div className="ier-cell-strong">{experienceSummary}</div>
                        {entry.selectedExperience && (
                          <small>{calculateExperienceYears(entry.selectedExperience).toFixed(2)} yrs</small>
                        )}
                      </td>
                      <td>{eligibilitySummary}</td>
                      <td>{derivePerformanceLabel(entry.performanceStatus)}</td>
                      <td>
                        <span className={`ier-remark-badge status-${remarkStatus}`}>
                          {REMARK_LABELS[remarkStatus] || remarkStatus}
                        </span>
                        {entry.remarkNote && (
                          <small className="ier-remark-note">Note: {entry.remarkNote}</small>
                        )}
                        <div className="ier-remark-controls">
                          <button
                            type="button"
                            className="ier-outline-btn"
                            onClick={() => handleRemark(entry, "qualified")}
                            disabled={remarkUpdatingId === entry.id}
                          >
                            Qualify
                          </button>
                          <button
                            type="button"
                            className="ier-outline-btn danger"
                            onClick={() => handleRemark(entry, "disqualified")}
                            disabled={remarkUpdatingId === entry.id}
                          >
                            Disqualify
                          </button>
                          <button
                            type="button"
                            className="ier-outline-btn subtle"
                            onClick={() => handleRemark(entry, "pending")}
                            disabled={remarkUpdatingId === entry.id}
                          >
                            Clear
                          </button>
                        </div>
                      </td>
                      <td>
                        <div className="ier-actions">
                          <button
                            type="button"
                            className="ier-outline-btn"
                            onClick={() => openDetail(entry)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="ier-outline-btn danger"
                            onClick={() => handleRemove(entry)}
                            disabled={removingId === entry.id}
                          >
                            {removingId === entry.id ? "Removing..." : "Remove"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {detailModal && (
        <div className="ier-modal-backdrop" onClick={closeDetailModal}>
          <div
            className="ier-modal-content"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ier-modal-header">
              <h2>IER Details</h2>
              <button type="button" className="ier-modal-close" onClick={closeDetailModal}>
                ×
              </button>
            </div>
            <div className="ier-modal-body">
              {detailModal.loading || !detailModal.data ? (
                <p>Loading details...</p>
              ) : (
                <>
                  <div className="ier-detail-summary">
                    <div>
                      <span className="ier-detail-label">Application Code</span>
                      <strong>{detailModal.data.entry.applicationCode}</strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Announcement</span>
                      <strong>{getAnnouncementDisplay(detailModal.data.entry)}</strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Teacher</span>
                      <strong>{formatApplicantName(detailModal.data.entry.teacher)}</strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Grade Level</span>
                      <strong>{formatGradeLevel(detailModal.data.entry.gradeLevel, detailModal.data.entry.gradeLevelCode)}</strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Target Position</span>
                      <strong>{getTargetPositionDisplay(detailModal.data.entry)}</strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Target Position</span>
                      <strong>
                        {detailModal.data.entry.position?.title || detailModal.data.entry.targetPosition || "--"}
                        {detailModal.data.entry.position?.code ? ` (${detailModal.data.entry.position.code})` : ""}
                      </strong>
                    </div>
                    <div>
                      <span className="ier-detail-label">Remark Status</span>
                      <strong>{REMARK_LABELS[detailModal.data.entry.remarkStatus] || detailModal.data.entry.remarkStatus}</strong>
                    </div>
                    {detailModal.data.entry.remarkNote && (
                      <div>
                        <span className="ier-detail-label">Remark Note</span>
                        <p>{detailModal.data.entry.remarkNote}</p>
                      </div>
                    )}
                    <div>
                      <span className="ier-detail-label">Last Updated</span>
                      <strong>{formatDateTime(detailModal.data.entry.updatedAt)}</strong>
                    </div>
                  </div>

                  <section className="ier-detail-section">
                    <h3>Selected Highlights</h3>
                    <div className="ier-highlight-grid">
                      <div>
                        <span className="ier-detail-label">Education</span>
                        <p>{detailModal.data.entry.selectedEducation ? `${detailModal.data.entry.selectedEducation.level || ""} ${detailModal.data.entry.selectedEducation.degreeTitle || ""}`.trim() : "--"}</p>
                      </div>
                      <div>
                        <span className="ier-detail-label">Training</span>
                        <p>{detailModal.data.entry.selectedTraining?.title || "--"}</p>
                      </div>
                      <div>
                        <span className="ier-detail-label">Experience</span>
                        <p>{detailModal.data.entry.selectedExperience ? formatPosition(detailModal.data.entry.selectedExperience.positionTitle, detailModal.data.entry.selectedExperience.positionCode) : "--"}</p>
                      </div>
                      <div>
                        <span className="ier-detail-label">Eligibility</span>
                        <p>{detailModal.data.entry.selectedEligibility?.eligibilityType || "--"}</p>
                      </div>
                      <div>
                        <span className="ier-detail-label">Performance</span>
                        <p>{detailModal.data.entry.performanceStatus || "Not evaluated"}</p>
                      </div>
                    </div>
                  </section>

                  <section className="ier-detail-section">
                    <h3>Approved Records</h3>
                    <div className="ier-detail-columns">
                      <div>
                        <h4>Education</h4>
                        {detailModal.data.educationOptions.length === 0 ? (
                          <p className="ier-empty">No approved education records.</p>
                        ) : (
                          <ul className="ier-evidence-list">
                            {detailModal.data.educationOptions.map((record) => (
                              <li key={record.id}>
                                <div>
                                  <strong>{record.level}</strong>
                                  <span>{record.degreeTitle}</span>
                                  <small>{record.school}</small>
                                </div>
                                {record.evidenceLink && (
                                  <button type="button" onClick={() => evidence.openEvidence(record.evidenceLink)}>View</button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <h4>Training</h4>
                        {detailModal.data.trainingRecords.length === 0 ? (
                          <p className="ier-empty">No approved training records.</p>
                        ) : (
                          <ul className="ier-evidence-list">
                            {detailModal.data.trainingRecords.map((record) => (
                              <li key={record.id}>
                                <div>
                                  <strong>{record.title}</strong>
                                  <span>{record.provider}</span>
                                  <small>{formatDate(record.startDate)} - {formatDate(record.endDate)} | {record.hours} hrs</small>
                                </div>
                                {record.evidenceLink && (
                                  <button type="button" onClick={() => evidence.openEvidence(record.evidenceLink)}>View</button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <h4>Experience</h4>
                        {detailModal.data.experienceRecords.length === 0 ? (
                          <p className="ier-empty">No approved experience records.</p>
                        ) : (
                          <ul className="ier-evidence-list">
                            {detailModal.data.experienceRecords.map((record) => (
                              <li key={record.id}>
                                <div>
                                  <strong>{formatPosition(record.positionTitle, record.positionCode)}</strong>
                                  <span>{record.employerName}</span>
                                  <small>{formatDate(record.startDate)} - {record.isCurrent ? "Present" : formatDate(record.endDate)}</small>
                                </div>
                                {record.evidenceLink && (
                                  <button type="button" onClick={() => evidence.openEvidence(record.evidenceLink)}>View</button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <h4>Eligibility</h4>
                        {detailModal.data.eligibilityOptions.length === 0 ? (
                          <p className="ier-empty">No approved eligibility records.</p>
                        ) : (
                          <ul className="ier-evidence-list">
                            {detailModal.data.eligibilityOptions.map((record) => (
                              <li key={record.id}>
                                <div>
                                  <strong>{record.eligibilityType}</strong>
                                  <span>Exam Date: {formatDate(record.examinationDate)}</span>
                                  {record.rating && <small>Rating: {record.rating}</small>}
                                </div>
                                {record.evidenceLink && (
                                  <button type="button" onClick={() => evidence.openEvidence(record.evidenceLink)}>View</button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </section>

                  <section className="ier-detail-section">
                    <h3>Performance Records</h3>
                    {detailModal.data.performanceRecords.length === 0 ? (
                      <p className="ier-empty">No IPCRF records found.</p>
                    ) : (
                      <ul className="ier-performance-list">
                        {detailModal.data.performanceRecords.map((record) => (
                          <li key={record.id}>
                            <div>
                              <strong>SY {record.year}</strong>
                              <span>Rating: {record.rating ?? "--"}</span>
                              <small>Status: {record.status}</small>
                            </div>
                            {record.file_path && (
                              <button type="button" onClick={() => evidence.openEvidence(record.file_path)}>View</button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {evidence.modal}
    </div>
  );
}
