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
import {
  getPositionCodeFromLabel,
  getPositionLabel
} from "../../constants/positionTitles";
import {
  getGradeLevelLabel,
  getGradeLevelCodeFromLabel
} from "../../constants/gradeLevels";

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
    announcement: "all",
    year: "all"
  });
  const [detailModal, setDetailModal] = useState(null);
  const [remarkUpdatingId, setRemarkUpdatingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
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

  useEffect(() => {
    loadEntries();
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

  const announcementFilterOptions = useMemo(() => {
    const labels = new Set();
    entries.forEach((entry) => {
      const title = (entry.announcementTitle || entry.announcement?.title || "").trim();
      if (title) {
        labels.add(title);
      }
    });

    return Array.from(labels)
      .sort((a, b) => a.localeCompare(b))
      .map((title) => ({ value: title, label: title }));
  }, [entries]);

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
    return entries.filter((entry) => {
      if (filters.status !== "all" && entry.remarkStatus !== filters.status) {
        return false;
      }

      if (filters.announcement !== "all") {
        const announcementTitle = (entry.announcementTitle || entry.announcement?.title || "").trim();
        if (announcementTitle !== filters.announcement) {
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
        entry.announcement?.title
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [entries, filters]);

  const groupedEntries = useMemo(() => {
    const map = new Map();
    filteredEntries.forEach((entry) => {
      const display = getAnnouncementDisplay(entry);

      if (!map.has(display)) {
        map.set(display, []);
      }
      map.get(display).push(entry);
    });

    return Array.from(map.entries()).map(([display, items]) => {
      const sorted = [...items].sort((a, b) => {
        if (a.applicationYear !== b.applicationYear) {
          return b.applicationYear - a.applicationYear;
        }
        return a.sequenceNumber - b.sequenceNumber;
      });
      return { display, items: sorted };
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

  const entriesCount = filteredEntries.length;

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
          placeholder="Search by email, code, or announcement"
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />

        <select
          className="ier-select"
          value={filters.announcement}
          onChange={(event) => updateFilter("announcement", event.target.value)}
        >
          <option value="all">All Announcements</option>
          {announcementFilterOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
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

      {!loading && groupedEntries.map(({ display, items }) => (
        <section key={display} className="ier-section">
          <header className="ier-section-header">
            <h2>{display}</h2>
            <span>{items.length} teacher{items.length === 1 ? "" : "s"}</span>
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
                {items.map((entry) => {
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
