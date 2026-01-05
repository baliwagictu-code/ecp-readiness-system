import "../admin/AdminDocuments.css";
import "./AssignedTeachers.css";
import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useEvidenceViewer } from "../../components/EvidenceViewer";

import {
  adminReviewEducation
} from "../../services/educationApi";
import { adminReviewEligibility } from "../../services/eligibilityApi";
import { adminReviewTraining } from "../../services/trainingApi";
import { adminReviewExperience } from "../../services/experienceApi";
import {
  adminReviewAchievement,
  API_ROOT as ACHIEVEMENTS_API_ROOT
} from "../../services/achievementsApi";
import { getAuthToken } from "../../services/authStorage";
import {
  listAssignmentsForAssessor,
  getTeacherDocumentBundle
} from "../../services/documentAssignmentsApi";
import {
  listIER,
  setIERRemark
} from "../../services/ierApi";

const SECTION_FILTERS = [
  { key: "education", label: "Education" },
  { key: "eligibility", label: "Eligibility" },
  { key: "training", label: "Training" },
  { key: "experience", label: "Experience" },
  { key: "ipcrf", label: "Performance (IPCRF)" },
  { key: "achievements", label: "Achievements" }
];

const DEFAULT_VISIBLE_SECTIONS = SECTION_FILTERS.reduce((acc, section) => {
  acc[section.key] = true;
  return acc;
}, {});

const STATUS_FILTERS = ["all", "pending", "approved", "rejected", "incomplete"];

function formatDate(value) {
  if (!value) return "Not specified";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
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

function deriveAdjectival(rating) {
  if (rating >= 4.5) return "Outstanding";
  if (rating >= 3.5) return "Very Satisfactory";
  if (rating >= 2.5) return "Satisfactory";
  if (rating >= 1.5) return "Unsatisfactory";
  if (rating >= 1) return "Poor";
  return "Not rated";
}

function derivePerformanceStatus(rating) {
  if (rating == null || Number.isNaN(rating)) return "Not evaluated";
  return rating >= 2.5 ? "MET" : "NOT MET";
}

function formatRating(value) {
  if (value == null) return "--";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "--";
  return numeric.toFixed(2);
}

function resolveEvidenceLink(path) {
  if (!path) return null;
  if (/^https?:/i.test(path)) {
    return path;
  }

  return `${ACHIEVEMENTS_API_ROOT}/${String(path).replace(/^[\\/]+/, "")}`;
}

function sumApprovedTrainingHours(records = []) {
  return records
    .filter((record) => record.status === "Approved")
    .reduce((total, record) => total + (Number(record.hours) || 0), 0);
}

function calculateExperienceYears(record) {
  if (!record || !record.startDate) return 0;
  const start = new Date(record.startDate);
  if (Number.isNaN(start.getTime())) return 0;
  const rawEnd = record.endDate ? new Date(record.endDate) : null;
  const endValid = rawEnd && !Number.isNaN(rawEnd.getTime()) ? rawEnd : new Date();
  const effectiveEnd = record.isCurrent ? new Date() : endValid;
  if (effectiveEnd < start) return 0;
  const diff = effectiveEnd.getTime() - start.getTime();
  const years = diff / (1000 * 60 * 60 * 24 * 365.25);
  return Number.isFinite(years) ? years : 0;
}

function sumApprovedExperienceYears(records = []) {
  return records
    .filter((record) => record.status === "Approved")
    .reduce((total, record) => total + calculateExperienceYears(record), 0);
}

function getStatus(teacher) {
  const educationStatuses = (teacher.education || []).map((record) => (record.status || "").toLowerCase());
  const eligibilityStatuses = (teacher.eligibility || []).map((record) => (record.status || "").toLowerCase());
  const trainingStatuses = (teacher.training || []).map((record) => (record.status || "").toLowerCase());
  const experienceStatuses = (teacher.experience || []).map((record) => (record.status || "").toLowerCase());
  const ipcrfStatuses = (teacher.ipcrf || []).map((record) => (record.status || "").toLowerCase());
  const achievementStatuses = (teacher.achievements || []).map((record) => (record.status || "").toLowerCase());

  const statuses = [
    ...educationStatuses,
    ...eligibilityStatuses,
    ...trainingStatuses,
    ...experienceStatuses,
    ...ipcrfStatuses,
    ...achievementStatuses
  ].filter(Boolean);

  if (statuses.some((status) => status === "pending" || status === "returned")) {
    return "pending";
  }

  if (statuses.includes("rejected")) {
    return "rejected";
  }

  if (statuses.length > 0 && statuses.every((status) => status === "approved")) {
    return "approved";
  }

  return "incomplete";
}

function normalizeTeacherBundle(bundle, assignment) {
  if (!bundle && !assignment) return null;

  const teacher = bundle?.teacher || assignment?.teacher || {};
  const teacherId = teacher.id || assignment?.teacherId || assignment?.teacher_id;
  if (!teacherId) {
    return null;
  }

  const assignmentData = bundle?.assignment || assignment || null;

  const education = Array.isArray(bundle?.education) ? [...bundle.education] : [];
  const eligibility = Array.isArray(bundle?.eligibility) ? [...bundle.eligibility] : [];
  const training = Array.isArray(bundle?.training) ? [...bundle.training] : [];
  const experience = Array.isArray(bundle?.experience) ? [...bundle.experience] : [];
  const achievements = Array.isArray(bundle?.achievements) ? [...bundle.achievements] : [];
  const ipcrf = Array.isArray(bundle?.ipcrf) ? [...bundle.ipcrf] : [];

  education.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  eligibility.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  training.sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0));
  experience.sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0));
  achievements.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  ipcrf.sort((a, b) => {
    const yearA = a.year ?? 0;
    const yearB = b.year ?? 0;
    if (yearA === yearB) {
      return (a.id ?? 0) - (b.id ?? 0);
    }
    return yearA - yearB;
  });

  return {
    teacherId,
    email: teacher.email || assignment?.teacher?.email || "",
    education,
    eligibility,
    training,
    experience,
    achievements,
    ipcrf,
    assignment: assignmentData
  };
}

export default function AssignedTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [visibleSections, setVisibleSections] = useState(DEFAULT_VISIBLE_SECTIONS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [remarkUpdatingId, setRemarkUpdatingId] = useState(null);
  const evidence = useEvidenceViewer();

  const loadAssignments = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError(null);
      const response = await listAssignmentsForAssessor();
      const assignments = Array.isArray(response.data) ? response.data : [];

      const results = await Promise.allSettled(
        assignments.map(async (assignment) => {
          const teacherId = assignment?.teacherId || assignment?.teacher_id;
          if (!teacherId) return null;
          const bundleResponse = await getTeacherDocumentBundle(teacherId);
          const bundle = bundleResponse.data || {};
          return normalizeTeacherBundle(bundle, assignment);
        })
      );

      const teacherList = [];
      const failures = [];

      results.forEach((result, index) => {
        if (result.status === "fulfilled" && result.value) {
          teacherList.push(result.value);
        } else if (result.status === "rejected") {
          const assignment = assignments[index];
          const label = assignment?.teacher?.email || `Teacher #${assignment?.teacherId || "--"}`;
          failures.push(label);
        }
      });

      teacherList.sort((a, b) => {
        const labelA = (a.email || `Teacher ${a.teacherId}`).toLowerCase();
        const labelB = (b.email || `Teacher ${b.teacherId}`).toLowerCase();
        if (labelA === labelB) {
          return (a.teacherId || 0) - (b.teacherId || 0);
        }
        return labelA.localeCompare(labelB);
      });

      if (teacherList.length) {
        try {
          const teacherIds = teacherList.map((teacher) => teacher.teacherId).filter(Boolean);
          if (teacherIds.length) {
            const ierResponse = await listIER({ teacherIds: teacherIds.join(","), view: "summary" });
            const ierEntries = Array.isArray(ierResponse.data) ? ierResponse.data : [];
            const ierLookup = ierEntries.reduce((acc, entry) => {
              if (!entry || !entry.teacherId) return acc;
              acc[entry.teacherId] = entry;
              return acc;
            }, {});
            teacherList.forEach((teacher) => {
              teacher.ier = ierLookup[teacher.teacherId] || null;
            });
          }
        } catch (ierError) {
          console.error("assessor load IER", ierError);
        }
      }

      setTeachers(teacherList);
      setExpanded((prev) => {
        const next = {};
        teacherList.forEach((teacher) => {
          next[teacher.teacherId] = Boolean(prev[teacher.teacherId]);
        });
        return next;
      });

      if (failures.length) {
        toast.error(`Unable to load some records: ${failures.join(", ")}`);
      }
    } catch (err) {
      console.error("assessor assignments load", err);
      const message = err?.response?.status === 403
        ? "You do not have permission to view assigned documents."
        : "Failed to load assigned documents.";
      setError(message);
      setTeachers([]);
      toast.error(message);
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const filteredTeachers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const email = (teacher.email || "").toLowerCase();
      const status = getStatus(teacher);
      if (query && !email.includes(query)) {
        return false;
      }
      if (filter === "all") {
        return true;
      }
      return status === filter;
    });
  }, [teachers, search, filter]);

  function toggleExpand(id) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleSectionVisibility(key) {
    setVisibleSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function refreshSilently() {
    await loadAssignments({ silent: true });
  }

  async function handleIERRemark(entry, status) {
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
      await refreshSilently();
    } catch (error) {
      console.error("assessor remark", error);
      const message = error?.response?.data?.message || "Failed to update remark";
      toast.error(message);
    } finally {
      setRemarkUpdatingId(null);
    }
  }

  async function approvePerformance(id) {
    try {
      await axios.put(
        `/api/ipcrf/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${getAuthToken()}` } }
      );
      toast.success("Performance record approved");
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to approve performance record");
    }
  }

  async function rejectPerformance(id) {
    const notes = prompt("Enter rejection notes:");
    if (!notes) return;

    try {
      await axios.put(
        `/api/ipcrf/${id}/reject`,
        { admin_notes: notes },
        { headers: { Authorization: `Bearer ${getAuthToken()}` } }
      );
      toast.success("Performance record rejected");
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to reject performance record");
    }
  }

  async function reviewEducation(id, status) {
    let reviewerComments = null;
    if (status === "Rejected") {
      reviewerComments = prompt("Provide reviewer comments (required):");
      if (!reviewerComments) {
        toast.info("Rejection cancelled");
        return;
      }
    }

    try {
      await adminReviewEducation(id, { status, reviewerComments });
      toast.success(`Education marked as ${status}`);
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update education record");
    }
  }

  async function reviewEligibility(id, status) {
    let reviewerComments = null;
    if (status === "Rejected") {
      reviewerComments = prompt("Provide reviewer comments (required):");
      if (!reviewerComments) {
        toast.info("Rejection cancelled");
        return;
      }
    }

    try {
      await adminReviewEligibility(id, { status, reviewerComments });
      toast.success(`Eligibility marked as ${status}`);
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update eligibility record");
    }
  }

  async function reviewTraining(id, status) {
    let reviewerComments = null;
    if (status === "Rejected") {
      reviewerComments = prompt("Provide reviewer comments (required):");
      if (!reviewerComments) {
        toast.info("Rejection cancelled");
        return;
      }
    }

    try {
      await adminReviewTraining(id, { status, reviewerComments });
      toast.success(`Training marked as ${status}`);
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update training record");
    }
  }

  async function reviewExperience(id, status) {
    let reviewerComments = null;
    if (status === "Rejected") {
      reviewerComments = prompt("Provide reviewer comments (required):");
      if (!reviewerComments) {
        toast.info("Rejection cancelled");
        return;
      }
    }

    try {
      await adminReviewExperience(id, { status, reviewerComments });
      toast.success(`Experience marked as ${status}`);
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update experience record");
    }
  }

  async function approveAchievement(id) {
    try {
      await adminReviewAchievement(id, { status: "Approved" });
      toast.success("Achievement approved");
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to approve achievement");
    }
  }

  async function rejectAchievement(id) {
    const comments = prompt("Enter rejection comments:");
    if (!comments) return;

    try {
      await adminReviewAchievement(id, { status: "Rejected", reviewer_comments: comments });
      toast.success("Achievement rejected");
      await refreshSilently();
    } catch (error) {
      console.error(error);
      toast.error("Failed to reject achievement");
    }
  }

  return (
    <div className="assessor-docs-container">
      <h1>Assigned Document Reviews</h1>
      <p className="subtitle">
        Review supporting documents submitted by teachers assigned to you.
      </p>

      <div className="assessor-controls">
        <input
          type="text"
          className="assessor-search-input"
          placeholder="Search by teacher email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="assessor-filters">
          {STATUS_FILTERS.map((statusKey) => (
            <button
              key={statusKey}
              className={`filter-btn ${filter === statusKey ? "active" : ""}`}
              onClick={() => setFilter(statusKey)}
              type="button"
            >
              {statusKey.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="assessor-section-toggle">
          {SECTION_FILTERS.map((option) => (
            <label key={option.key} className="section-filter-option">
              <input
                type="checkbox"
                checked={visibleSections[option.key]}
                onChange={() => toggleSectionVisibility(option.key)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          className="assessor-refresh-btn"
          onClick={() => loadAssignments({ silent: true })}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="teacher-doc-list">
        {loading && teachers.length === 0 && (
          <p className="empty-section">Loading assigned submissions...</p>
        )}

        {!loading && filteredTeachers.length === 0 && (
          <p className="empty-section">No assigned submissions match the current filters.</p>
        )}

        {!loading && filteredTeachers.map((teacher) => {
          const status = getStatus(teacher);
          const teacherLabel = teacher.email || `Teacher ${teacher.teacherId}`;
          const educationList = teacher.education || [];
          const eligibilityList = teacher.eligibility || [];
          const trainingList = teacher.training || [];
          const experienceList = teacher.experience || [];
          const ipcrfList = teacher.ipcrf || [];
          const achievementsList = teacher.achievements || [];
          const assignment = teacher.assignment || null;
          const assignedBy = assignment?.assignedByUser?.email || "Admin";
          const assignedOn = assignment?.createdAt ? formatDateTime(assignment.createdAt) : "--";
          const ierEntry = teacher.ier || null;
          const trainingHoursTotal = sumApprovedTrainingHours(trainingList);
          const experienceYearsTotal = sumApprovedExperienceYears(experienceList);

          return (
            <div key={teacher.teacherId} className="teacher-collapse-card">
              <div className="teacher-header" onClick={() => toggleExpand(teacher.teacherId)}>
                <div>
                  <h3>{teacherLabel}</h3>
                  <p className="teacher-id">Teacher ID: {teacher.teacherId}</p>
                  <p className="teacher-id">Assigned by {assignedBy} • {assignedOn}</p>
                </div>
                <div className="teacher-header-meta">
                  <span className={`status-badge ${status}`}>{status.toUpperCase()}</span>
                </div>
              </div>

              {expanded[teacher.teacherId] && (
                <div className="teacher-body">
                  {ierEntry && (
                    <div className="ier-summary-card">
                      <div className="ier-summary-header">
                        <div>
                          <h4>Initial Evaluation Result</h4>
                          <p className="ier-summary-subtitle">
                            Application Code: <strong>{ierEntry.applicationCode}</strong>
                          </p>
                        </div>
                        <div className={`ier-status-badge status-${(ierEntry.remarkStatus || "pending").toLowerCase()}`}>
                          {ierEntry.remarkStatus.toUpperCase()}
                        </div>
                      </div>
                      <div className="ier-summary-grid">
                        <div>
                          <span className="ier-summary-label">Education</span>
                          <span className="ier-summary-value">{ierEntry.selectedEducation?.level || "--"}</span>
                        </div>
                        <div>
                          <span className="ier-summary-label">Training Hours</span>
                          <span className="ier-summary-value">{trainingHoursTotal}</span>
                        </div>
                        <div>
                          <span className="ier-summary-label">Experience Years</span>
                          <span className="ier-summary-value">{experienceYearsTotal.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="ier-summary-label">Eligibility</span>
                          <span className="ier-summary-value">{ierEntry.selectedEligibility?.eligibilityType || "--"}</span>
                        </div>
                        <div>
                          <span className="ier-summary-label">Performance</span>
                          <span className="ier-summary-value">{ierEntry.performanceStatus || "Not evaluated"}</span>
                        </div>
                      </div>
                      <div className="ier-summary-actions">
                        <div className="ier-remark-actions">
                          <span className="ier-remark-label">Remark:</span>
                          <button
                            type="button"
                            className="outline-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleIERRemark(ierEntry, "qualified");
                            }}
                            disabled={remarkUpdatingId === ierEntry.id}
                          >
                            Mark Qualified
                          </button>
                          <button
                            type="button"
                            className="outline-btn danger"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleIERRemark(ierEntry, "disqualified");
                            }}
                            disabled={remarkUpdatingId === ierEntry.id}
                          >
                            Mark Disqualified
                          </button>
                          <button
                            type="button"
                            className="outline-btn subtle"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleIERRemark(ierEntry, "pending");
                            }}
                            disabled={remarkUpdatingId === ierEntry.id}
                          >
                            Clear Remark
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {(() => {
                    const sections = [
                      {
                        key: "education",
                        title: "Education Records",
                        content: () => (
                          educationList.length === 0 ? (
                            <p className="empty-section">No education records submitted.</p>
                          ) : (
                            educationList.map((record) => {
                              const statusClass = (record.status || "Pending").toLowerCase();
                              const label = record.status ? record.status.toUpperCase() : "PENDING";
                              const completionText = record.isCompleted
                                ? `Completed ${record.yearGraduated || "(year not set)"}`
                                : `${record.unitsEarned ?? 0} unit(s) earned`;

                              return (
                                <div key={record.id} className="doc-row education-row">
                                  <div className="education-summary">
                                    <p className="education-degree">
                                      {record.level} — {record.degreeTitle}
                                    </p>
                                    {record.majorSpecialization && (
                                      <p className="education-meta">Major/Specialization: {record.majorSpecialization}</p>
                                    )}
                                    <p className="education-meta">School: {record.school}</p>
                                    <p className="education-meta">{completionText}</p>
                                    {!record.isCompleted && record.lastTermAttended && (
                                      <p className="education-meta">Last Term Attended: {record.lastTermAttended}</p>
                                    )}
                                    {record.reviewerComments && (
                                      <p className="admin-note-text">Reviewer notes: {record.reviewerComments}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{label}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewEducation(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => reviewEducation(record.id, "Rejected")}
                                      disabled={record.status === "Rejected"}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      },
                      {
                        key: "eligibility",
                        title: "Eligibility Records",
                        content: () => (
                          eligibilityList.length === 0 ? (
                            <p className="empty-section">No eligibility records submitted.</p>
                          ) : (
                            eligibilityList.map((record) => {
                              const statusClass = (record.status || "Pending").toLowerCase();
                              const label = record.status ? record.status.toUpperCase() : "PENDING";

                              return (
                                <div key={record.id} className="doc-row eligibility-row">
                                  <div className="eligibility-summary">
                                    <p className="eligibility-type">{record.eligibilityType}</p>
                                    {record.prcLicenseNumber && (
                                      <p className="eligibility-meta">PRC License No.: {record.prcLicenseNumber}</p>
                                    )}
                                    <p className="eligibility-meta">
                                      Exam Date: {record.examinationDate ? new Date(record.examinationDate).toLocaleDateString() : "Not set"}
                                    </p>
                                    {record.rating && (
                                      <p className="eligibility-meta">Rating: {record.rating}</p>
                                    )}
                                    {record.reviewerComments && (
                                      <p className="admin-note-text">Reviewer notes: {record.reviewerComments}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{label}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewEligibility(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => reviewEligibility(record.id, "Rejected")}
                                      disabled={record.status === "Rejected"}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      },
                      {
                        key: "training",
                        title: "Training Records",
                        content: () => (
                          trainingList.length === 0 ? (
                            <p className="empty-section">No training records submitted.</p>
                          ) : (
                            trainingList.map((record) => {
                              const statusClass = (record.status || "").toLowerCase();
                              const statusLabel = record.status ? record.status.toUpperCase() : "UNSET";
                              const details = [record.trainingType, record.level, record.modality]
                                .filter(Boolean)
                                .join(" • ") || "--";

                              return (
                                <div key={record.id} className="doc-row">
                                  <div>
                                    <p className="doc-title">{record.title}</p>
                                    <p className="doc-meta">{record.provider}</p>
                                    <p className="doc-meta">
                                      {formatDate(record.startDate)} - {formatDate(record.endDate)}
                                    </p>
                                    <p className="doc-meta">Details: {details} • Hours: {record.hours ?? "--"}</p>
                                    {record.reviewerComments && (
                                      <p className="admin-note-text">Reviewer notes: {record.reviewerComments}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{statusLabel}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewTraining(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => reviewTraining(record.id, "Rejected")}
                                      disabled={record.status === "Rejected"}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      },
                      {
                        key: "experience",
                        title: "Experience Records",
                        content: () => (
                          experienceList.length === 0 ? (
                            <p className="empty-section">No experience records submitted.</p>
                          ) : (
                            experienceList.map((record) => {
                              const statusClass = (record.status || "").toLowerCase();
                              const statusLabel = record.status ? record.status.toUpperCase() : "UNSET";
                              const duration = record.isCurrent
                                ? `${formatDate(record.startDate)} - Present`
                                : `${formatDate(record.startDate)} - ${formatDate(record.endDate)}`;
                              const years = typeof record.yearsOfExperience === "number"
                                ? `${record.yearsOfExperience.toFixed(2)} yrs`
                                : "--";

                              return (
                                <div key={record.id} className="doc-row">
                                  <div>
                                    <p className="doc-title">{record.employerName}</p>
                                    <p className="doc-meta">
                                      {record.positionTitle} • {record.experienceType} • {record.documentType}
                                    </p>
                                    <p className="doc-meta">Duration: {duration} • Years: {years}</p>
                                    {record.reviewerComments && (
                                      <p className="admin-note-text">Reviewer notes: {record.reviewerComments}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{statusLabel}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewExperience(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => reviewExperience(record.id, "Rejected")}
                                      disabled={record.status === "Rejected"}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      },
                      {
                        key: "ipcrf",
                        title: "Performance (IPCRF)",
                        content: () => (
                          ipcrfList.length === 0 ? (
                            <p className="empty-section">No performance (IPCRF) records submitted.</p>
                          ) : (
                            ipcrfList.map((record) => {
                              const ratingValue = Number(record.rating);
                              const ratingText = formatRating(record.rating);
                              const adjective = Number.isNaN(ratingValue) ? "--" : deriveAdjectival(ratingValue);
                              const statusLabel = Number.isNaN(ratingValue) ? "--" : derivePerformanceStatus(ratingValue);
                              const reviewStatus = (record.status || "").toUpperCase() || "PENDING";
                              const statusClass = (record.status || "pending").toLowerCase();
                              const evidenceHref = resolveEvidenceLink(record.file_path);

                              return (
                                <div key={record.id} className="doc-row">
                                  <div className="performance-summary">
                                    <p className="doc-title">School Year {record.year}</p>
                                    <p className="doc-meta">Final Rating: {ratingText}</p>
                                    <p className="doc-meta">Adjectival Rating: {adjective}</p>
                                    <p className="doc-meta">Performance Status: {statusLabel}</p>
                                    {record.admin_notes && (
                                      <p className="admin-note-text">Notes: {record.admin_notes}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{reviewStatus}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => {
                                        if (evidenceHref) {
                                          evidence.openEvidence(evidenceHref);
                                        } else {
                                          toast.info("No evidence link provided.");
                                        }
                                      }}
                                      disabled={!evidenceHref}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => approvePerformance(record.id)}
                                      disabled={record.status === "approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => rejectPerformance(record.id)}
                                      disabled={record.status === "rejected"}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      },
                      {
                        key: "achievements",
                        title: "Achievements",
                        content: () => (
                          achievementsList.length === 0 ? (
                            <p className="empty-section">No achievements submitted.</p>
                          ) : (
                            achievementsList.map((achievement) => {
                              const statusLabel = (achievement.status || "Pending").toUpperCase();
                              const statusClass = (achievement.status || "pending").toLowerCase();
                              const evidenceHref = resolveEvidenceLink(achievement.evidenceLink);
                              const isApproved = achievement.status === "Approved";
                              const isRejected = achievement.status === "Rejected";
                              const categoryLabel = achievement.category === "Others (Specify)" && achievement.otherCategoryDetail
                                ? `${achievement.category} – ${achievement.otherCategoryDetail}`
                                : achievement.category;

                              return (
                                <div key={achievement.id} className="doc-row">
                                  <div>
                                    <p className="doc-title">{achievement.title}</p>
                                    <p className="doc-meta">{categoryLabel} • Year: {achievement.year}</p>
                                    <p className="doc-meta">
                                      Level: {achievement.level || "Not specified"}
                                      {achievement.roleContribution ? ` • Role: ${achievement.roleContribution}` : ""}
                                    </p>
                                    {achievement.reviewerComments && (
                                      <p className="admin-note-text">Notes: {achievement.reviewerComments}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{statusLabel}</span>
                                  <div className="doc-actions">
                                    <button
                                      className="doc-btn view-btn"
                                      onClick={() => {
                                        if (evidenceHref) {
                                          evidence.openEvidence(evidenceHref);
                                        } else {
                                          toast.info("No evidence link provided.");
                                        }
                                      }}
                                      disabled={!evidenceHref}
                                    >
                                      View
                                    </button>
                                    <button
                                      className="doc-btn approve-btn"
                                      onClick={() => approveAchievement(achievement.id)}
                                      disabled={isApproved}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="doc-btn reject-btn"
                                      onClick={() => rejectAchievement(achievement.id)}
                                      disabled={isRejected}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )
                        )
                      }
                    ].filter((section) => visibleSections[section.key]);

                    if (!sections.length) {
                      return <p className="empty-section">No sections selected. Enable a section above to view submissions.</p>;
                    }

                    return sections.map((section, index) => (
                      <div key={section.key}>
                        <div className="section-block">
                          <h4>{section.title}</h4>
                          {section.content()}
                        </div>
                        {index < sections.length - 1 && <hr className="section-divider" />}
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {evidence.modal}
    </div>
  );
}
