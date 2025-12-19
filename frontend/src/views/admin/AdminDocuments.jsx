import "./AdminDocuments.css";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useEvidenceViewer } from "../../components/EvidenceViewer";
import {
  API_ROOT,
  adminListAchievements,
  adminReviewAchievement
} from "../../services/achievementsApi";
import {
  adminListEducation,
  adminReviewEducation
} from "../../services/educationApi";
import {
  adminListEligibility,
  adminReviewEligibility
} from "../../services/eligibilityApi";
import {
  adminListTraining,
  adminReviewTraining
} from "../../services/trainingApi";
import {
  adminListExperience,
  adminReviewExperience
} from "../../services/experienceApi";
import {
  listDocumentAssignments,
  assignTeacherToAssessor,
  removeDocumentAssignment,
  listDocumentActionLogs
} from "../../services/documentAssignmentsApi";
import {
  createIER,
  listIER,
  setIERRemark
} from "../../services/ierApi";
import { listTeachers as listTeachersApi } from "../../services/adminTeacherApi";
import { POSITION_TITLE_OPTIONS } from "../../constants/positionTitles";
import { GRADE_LEVEL_OPTIONS, getGradeLevelLabel } from "../../constants/gradeLevels";
import { getPositionLabel } from "../../constants/positionTitles";

const SECTION_FILTERS = [
  { key: "education", label: "Education" },
  { key: "eligibility", label: "Eligibility" },
  { key: "training", label: "Training" },
  { key: "experience", label: "Experience" },
  { key: "ipcrf", label: "Performance (IPCRF)" },
  { key: "achievements", label: "Achievements" }
];

const DEFAULT_VISIBLE_SECTIONS = SECTION_FILTERS.reduce((acc, section) => {
  acc[section.key] = ["education", "eligibility", "training", "experience", "ipcrf", "achievements"].includes(section.key);
  return acc;
}, {});

const STATUS_FILTERS = ["all", "pending", "approved", "rejected", "incomplete"];
const ASSIGNMENT_FILTERS = ["all", "assigned", "unassigned"];
const ASSIGNMENT_FILTER_LABELS = {
  all: "All Assignments",
  assigned: "Assigned",
  unassigned: "Unassigned"
};

const SCROLL_STORAGE_KEY = "adminDocumentsScrollY";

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

function formatDateTime(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString();
}

function resolveEvidenceLink(path) {
  if (!path) return null;
  if (/^https?:/i.test(path)) {
    return path;
  }

  return `${API_ROOT}/${String(path).replace(/^[\\/]+/, "")}`;
}

function sumApprovedTrainingHours(records = []) {
  return records
    .filter((record) => record.status === "Approved")
    .reduce((total, record) => total + (Number(record.hours) || 0), 0);
}

function calculateExperienceYears(record) {
  if (!record || !record.startDate) {
    return 0;
  }

  const start = new Date(record.startDate);
  if (Number.isNaN(start.getTime())) {
    return 0;
  }

  const rawEnd = record.endDate ? new Date(record.endDate) : null;
  const endValid = rawEnd && !Number.isNaN(rawEnd.getTime()) ? rawEnd : new Date();
  const effectiveEnd = record.isCurrent ? new Date() : endValid;

  if (effectiveEnd < start) {
    return 0;
  }

  const diff = effectiveEnd.getTime() - start.getTime();
  const years = diff / (1000 * 60 * 60 * 24 * 365.25);
  return Number.isFinite(years) ? years : 0;
}

function sumApprovedExperienceYears(records = []) {
  return records
    .filter((record) => record.status === "Approved")
    .reduce((total, record) => total + calculateExperienceYears(record), 0);
}

function formatSelectedEducation(record) {
  if (!record) return null;
  const segments = [record.level, record.degreeTitle].filter(Boolean);
  const school = record.school ? `@ ${record.school}` : null;
  const year = record.yearGraduated ? `(${record.yearGraduated})` : null;
  return [segments.join(" — "), school, year].filter(Boolean).join(" ").trim() || null;
}

function formatSelectedTraining(record) {
  if (!record) return null;
  const title = record.title || "Training";
  const provider = record.provider ? ` • ${record.provider}` : "";
  const hours = record.hours != null ? ` • ${record.hours} hr${Number(record.hours) === 1 ? "" : "s"}` : "";
  return `${title}${provider}${hours}`.trim();
}

function formatSelectedExperience(record) {
  if (!record) return null;
  const role = record.positionTitle || record.experienceType || "Experience";
  const employer = record.employerName ? ` @ ${record.employerName}` : "";
  const start = record.startDate ? new Date(record.startDate) : null;
  const end = record.endDate ? new Date(record.endDate) : null;
  const startLabel = start && !Number.isNaN(start.getTime()) ? start.getFullYear() : null;
  const endLabel = record.isCurrent ? "Present" : end && !Number.isNaN(end.getTime()) ? end.getFullYear() : null;
  const range = startLabel ? ` • ${startLabel}${endLabel ? `-${endLabel}` : ""}` : "";
  return `${role}${employer}${range}`.trim();
}

function formatSelectedEligibility(record) {
  if (!record) return null;
  const type = record.eligibilityType || "Eligibility";
  const examDate = record.examinationDate ? new Date(record.examinationDate) : null;
  const examLabel = examDate && !Number.isNaN(examDate.getTime()) ? examDate.getFullYear() : null;
  const rating = record.rating != null ? ` • Rating ${record.rating}` : "";
  return `${type}${examLabel ? ` (${examLabel})` : ""}${rating}`.trim();
}

function teacherDisplay(teacher) {
  if (!teacher) return "Teacher";
  return teacher.name || teacher.email || `Teacher ${teacher.teacherId || ""}`;
}

const ELIGIBILITY_PRIORITY = {
  "RA 1080": 1,
  LET: 2,
  PBET: 3
};

const METRIC_GROUPS = [
  {
    type: "COI",
    rating: "Very Satisfactory",
    fields: [
      { label: "Proficient", formKey: "coiVsProficient", recordKey: "coi_vs_proficient" },
      { label: "Highly Proficient", formKey: "coiVsHighlyProficient", recordKey: "coi_vs_highly_proficient" },
      { label: "Distinguished", formKey: "coiVsDistinguished", recordKey: "coi_vs_distinguished" }
    ]
  },
  {
    type: "NCOI",
    rating: "Very Satisfactory",
    fields: [
      { label: "Proficient", formKey: "ncoiVsProficient", recordKey: "ncoi_vs_proficient" },
      { label: "Highly Proficient", formKey: "ncoiVsHighlyProficient", recordKey: "ncoi_vs_highly_proficient" },
      { label: "Distinguished", formKey: "ncoiVsDistinguished", recordKey: "ncoi_vs_distinguished" }
    ]
  },
  {
    type: "COI",
    rating: "Outstanding",
    fields: [
      { label: "Proficient", formKey: "coiOutstandingProficient", recordKey: "coi_outstanding_proficient" },
      { label: "Highly Proficient", formKey: "coiOutstandingHighlyProficient", recordKey: "coi_outstanding_highly_proficient" },
      { label: "Distinguished", formKey: "coiOutstandingDistinguished", recordKey: "coi_outstanding_distinguished" }
    ]
  },
  {
    type: "NCOI",
    rating: "Outstanding",
    fields: [
      { label: "Proficient", formKey: "ncoiOutstandingProficient", recordKey: "ncoi_outstanding_proficient" },
      { label: "Highly Proficient", formKey: "ncoiOutstandingHighlyProficient", recordKey: "ncoi_outstanding_highly_proficient" },
      { label: "Distinguished", formKey: "ncoiOutstandingDistinguished", recordKey: "ncoi_outstanding_distinguished" }
    ]
  }
];

const METRIC_FIELD_LIST = METRIC_GROUPS.flatMap((group) => group.fields.map((field) => field.formKey));

function buildMetricHighlights(record) {
  if (!record) return [];

  const highlights = [];

  METRIC_GROUPS.forEach(({ type, rating, fields }) => {
    fields.forEach(({ label, recordKey }) => {
      const rawValue = record?.[recordKey];
      const numeric = Number(rawValue);
      if (!Number.isNaN(numeric) && numeric > 0) {
        highlights.push(`${numeric} ${label} ${type}s at ${rating}`);
      }
    });
  });

  return highlights;
}

function formatMetricSummary(highlights) {
  if (!highlights.length) return "";
  if (highlights.length === 1) return highlights[0];
  if (highlights.length === 2) return `${highlights[0]} and ${highlights[1]}`;
  const head = highlights.slice(0, -1).join("; ");
  const tail = highlights[highlights.length - 1];
  return `${head}; and ${tail}`;
}

function recordToMetricsForm(record) {
  const form = {};
  METRIC_GROUPS.forEach(({ fields }) => {
    fields.forEach(({ formKey, recordKey }) => {
      const value = record?.[recordKey];
      form[formKey] = value === null || value === undefined ? "" : String(value);
    });
  });
  return form;
}

function formToMetricsPayload(form) {
  const payload = {};
  METRIC_FIELD_LIST.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(form, key)) {
      const rawValue = form[key];
      if (rawValue === "" || rawValue === null || rawValue === undefined) {
        payload[key] = null;
      } else {
        const numeric = Number(rawValue);
        payload[key] = Number.isNaN(numeric) ? null : Math.max(0, Math.trunc(numeric));
      }
    }
  });
  return payload;
}

function sortEligibilityByPriority(records = []) {
  return [...records].sort((a, b) => {
    const priorityA = ELIGIBILITY_PRIORITY[a.eligibilityType] || 99;
    const priorityB = ELIGIBILITY_PRIORITY[b.eligibilityType] || 99;
    if (priorityA === priorityB) {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    }
    return priorityA - priorityB;
  });
}

export default function AdminDocuments() {
  const [teachers, setTeachers] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [visibleSections, setVisibleSections] = useState(DEFAULT_VISIBLE_SECTIONS);
  const [loading, setLoading] = useState(false);
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [assessors, setAssessors] = useState([]);
  const [assignmentLookup, setAssignmentLookup] = useState({});
  const [assignmentModal, setAssignmentModal] = useState(null);
  const [assignmentActionLoading, setAssignmentActionLoading] = useState(false);
  const [logsModal, setLogsModal] = useState(null);
  const [ierEntries, setIEREntries] = useState([]);
  const [ierModal, setIERModal] = useState(null);
  const [ierSubmitting, setIERSubmitting] = useState(false);
  const [remarkUpdatingId, setRemarkUpdatingId] = useState(null);
  const [metricsModal, setMetricsModal] = useState(null);
  const [metricsSubmitting, setMetricsSubmitting] = useState(false);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    // Restore last scroll position for this page, even after reload.
    const saved = Number(sessionStorage.getItem(SCROLL_STORAGE_KEY));
    if (Number.isFinite(saved) && saved > 0) {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: saved, behavior: "auto" });
      });
    }

    const handleScroll = () => {
      sessionStorage.setItem(SCROLL_STORAGE_KEY, String(window.scrollY));
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      sessionStorage.setItem(SCROLL_STORAGE_KEY, String(window.scrollY));
    };
  }, []);

  useEffect(() => {
    loadDocuments({ showSpinner: true });
  }, []);

  async function loadDocuments({ showSpinner = false, preserveScroll = false } = {}) {
    const previousScroll = preserveScroll ? window.scrollY : null;
    try {
      if (showSpinner) {
        setLoading(true);
      }
      const headers = { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
      const [
        educationRes,
        eligibilityRes,
        trainingRes,
        experienceRes,
        ipRes,
        achievementRes,
        assignmentRes,
        assessorsRes,
        ierRes,
        teacherDirectoryRes
      ] = await Promise.all([
        adminListEducation(),
        adminListEligibility(),
        adminListTraining(),
        adminListExperience(),
        axios.get("/api/ipcrf/admin/all", headers),
        adminListAchievements({ status: "Pending,Returned,Rejected,Approved" }),
        listDocumentAssignments(),
        axios.get("/api/admin/assessors", headers),
        listIER({ view: "summary" }),
        listTeachersApi()
      ]);

      const educationRecords = Array.isArray(educationRes.data) ? educationRes.data : [];
      const eligibilityRecords = Array.isArray(eligibilityRes.data) ? eligibilityRes.data : [];
      const trainingRecords = Array.isArray(trainingRes.data) ? trainingRes.data : [];
      const experienceRecords = Array.isArray(experienceRes.data) ? experienceRes.data : [];
      const ipcrfRecords = Array.isArray(ipRes.data) ? ipRes.data : [];
      const achievements = Array.isArray(achievementRes.data) ? achievementRes.data : [];
      const assignments = Array.isArray(assignmentRes.data) ? assignmentRes.data : [];
      const assessorList = Array.isArray(assessorsRes.data) ? [...assessorsRes.data] : [];
      const ierData = Array.isArray(ierRes.data) ? ierRes.data : [];
      const teacherDirectory = Array.isArray(teacherDirectoryRes.data)
        ? teacherDirectoryRes.data.reduce((acc, t) => {
            acc[t.id] = t;
            return acc;
          }, {})
        : {};
      assessorList.sort((a, b) => {
        const emailA = (a.email || "").toLowerCase();
        const emailB = (b.email || "").toLowerCase();
        return emailA.localeCompare(emailB);
      });

      setAssessors(assessorList);
      setIEREntries(ierData);

      const ierLookup = ierData.reduce((acc, entry) => {
        if (!entry || !entry.teacherId) return acc;
        acc[entry.teacherId] = entry;
        return acc;
      }, {});

      const grouped = {};

      const ensureTeacher = (teacherId, email) => {
        if (!teacherId) return;
        const meta = teacherDirectory[teacherId] || {};
        const fullName = [meta.firstName, meta.middleName, meta.lastName].filter(Boolean).join(" ") || meta.name || "";
        const positionLabel = getPositionLabel(meta.positionCode) || meta.position || "";
        if (!grouped[teacherId]) {
          grouped[teacherId] = {
            teacherId,
            email: email || meta.email || "",
            name: fullName,
            position: positionLabel,
            positionCode: meta.positionCode || null,
            school: meta.school || "",
            employeeId: meta.employeeId || "",
            education: [],
            eligibility: [],
            training: [],
            experience: [],
            ipcrf: [],
            achievements: []
          };
        } else {
          if (email && !grouped[teacherId].email) grouped[teacherId].email = email;
          if (fullName && !grouped[teacherId].name) grouped[teacherId].name = fullName;
          if (positionLabel && !grouped[teacherId].position) grouped[teacherId].position = positionLabel;
          if (!grouped[teacherId].school && meta.school) grouped[teacherId].school = meta.school;
          if (!grouped[teacherId].employeeId && meta.employeeId) grouped[teacherId].employeeId = meta.employeeId;
        }
      };

      const assignmentMap = {};

      assignments.forEach((assignment) => {
        const teacherId = assignment.teacherId || assignment.teacher_id;
        const email = assignment.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId) return;
        assignmentMap[teacherId] = assignment;
      });

      setAssignmentLookup(assignmentMap);

      educationRecords.forEach((record) => {
        const teacherId = record.teacherId;
        const email = record.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].education.push(record);
      });

      eligibilityRecords.forEach((record) => {
        const teacherId = record.teacherId;
        const email = record.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].eligibility.push(record);
      });

      trainingRecords.forEach((record) => {
        const teacherId = record.teacherId;
        const email = record.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].training.push(record);
      });

      experienceRecords.forEach((record) => {
        const teacherId = record.teacherId;
        const email = record.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].experience.push(record);
      });

      ipcrfRecords.forEach((record) => {
        const teacherId = record.teacher_id;
        ensureTeacher(teacherId, record.email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].ipcrf.push(record);
      });

      achievements.forEach((achievement) => {
        const teacherId = achievement.teacherId || achievement.teacher_id;
        const email = achievement.teacher?.email;
        ensureTeacher(teacherId, email);
        if (!teacherId || !grouped[teacherId]) return;
        grouped[teacherId].achievements.push(achievement);
      });

      const teacherList = Object.values(grouped).map((teacher) => {
        teacher.education = [...teacher.education].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );

        teacher.eligibility = [...teacher.eligibility].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );

        teacher.training = [...teacher.training].sort(
          (a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)
        );

        teacher.experience = [...teacher.experience].sort(
          (a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)
        );

        teacher.ipcrf = [...teacher.ipcrf].sort((a, b) => {
          const yearA = a.year ?? 0;
          const yearB = b.year ?? 0;
          if (yearA === yearB) {
            return (a.id ?? 0) - (b.id ?? 0);
          }
          return yearA - yearB;
        });

        teacher.achievements = [...teacher.achievements].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );

        teacher.assignment = assignmentMap[teacher.teacherId] || null;
        teacher.ier = ierLookup[teacher.teacherId] || null;

        return teacher;
      });

      teacherList.sort((a, b) => {
        const labelA = (a.name || a.email || `Teacher ${a.teacherId}`).toLowerCase();
        const labelB = (b.name || b.email || `Teacher ${b.teacherId}`).toLowerCase();
        if (labelA === labelB) {
          return (a.teacherId || 0) - (b.teacherId || 0);
        }
        return labelA.localeCompare(labelB);
      });

      setTeachers(teacherList);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load submissions");
    } finally {
      setLoading(false);
      if (preserveScroll && previousScroll != null) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: previousScroll, behavior: "auto" });
        });
      }
    }
  }

  function toggleExpand(id) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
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

  const currentAssignmentModal = assignmentModal
    ? assignmentLookup[assignmentModal.teacher.teacherId] || assignmentModal.teacher.assignment || null
    : null;

  const logsModalRecords = logsModal?.records ?? [];
  const logsModalError = logsModal?.error || null;

  async function approvePerformance(id) {
    try {
      await axios.put(
        `/api/ipcrf/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      toast.success("Performance record approved");
      loadDocuments({ preserveScroll: true });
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
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      toast.success("Performance record rejected");
      loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to reject performance record");
    }
  }

  function openMetricsModal(teacher, record) {
    setMetricsModal({
      teacher,
      record,
      form: recordToMetricsForm(record)
    });
  }

  function closeMetricsModal() {
    setMetricsModal(null);
    setMetricsSubmitting(false);
  }

  function updateMetricsField(field, value) {
    setMetricsModal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        form: {
          ...prev.form,
          [field]: value
        }
      };
    });
  }

  async function submitMetricsModal() {
    if (!metricsModal) return;

    try {
      setMetricsSubmitting(true);
      const payload = formToMetricsPayload(metricsModal.form);
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      await axios.put(`/api/ipcrf/${metricsModal.record.id}/metrics`, payload, { headers });
      toast.success("IPCRF metrics updated");
      closeMetricsModal();
      loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to update IPCRF metrics");
    } finally {
      setMetricsSubmitting(false);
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
      loadDocuments({ preserveScroll: true });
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
      loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to update eligibility record");
    }
  }

  function openIERModal({
    teacher,
    approvedEducation,
    approvedTraining,
    approvedExperience,
    approvedEligibility,
    trainingHoursTotal,
    experienceYearsTotal
  }) {
    if (!teacher || !teacher.teacherId) return;

    if (!approvedEducation.length || !approvedTraining.length || !approvedExperience.length || !approvedEligibility.length) {
      toast.info("Complete approved education, training, experience, and eligibility records before creating an IER.");
      return;
    }

    const sortedEligibility = sortEligibilityByPriority(approvedEligibility);
    const currentYear = new Date().getFullYear();

    setIERModal({
      teacher,
      options: {
        education: approvedEducation,
        training: approvedTraining,
        experience: approvedExperience,
        eligibility: sortedEligibility
      },
      totals: {
        trainingHours: trainingHoursTotal,
        experienceYears: Number(experienceYearsTotal.toFixed(2))
      },
      form: {
        gradeLevelCode: "",
        targetPositionCode: "",
        applicationYear: currentYear,
        educationId: approvedEducation[0]?.id || "",
        trainingId: approvedTraining[0]?.id || "",
        experienceId: approvedExperience[0]?.id || "",
        eligibilityId: sortedEligibility[0]?.id || ""
      }
    });
  }

  function closeIERModal() {
    setIERModal(null);
    setIERSubmitting(false);
  }

  function handleIERFormChange(field, value) {
    setIERModal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        form: {
          ...prev.form,
          [field]: value
        }
      };
    });
  }

  async function handleCreateIER() {
    if (!ierModal) return;
    const {
      teacher,
      form: { gradeLevelCode, targetPositionCode, applicationYear, educationId, trainingId, experienceId, eligibilityId }
    } = ierModal;

    if (!educationId || !trainingId || !experienceId || !eligibilityId) {
      toast.error("Please select the records to display in the IER.");
      return;
    }

    const numericYear = Number(applicationYear);
    if (!numericYear || Number.isNaN(numericYear)) {
      toast.error("Application year must be a valid number.");
      return;
    }

    if (!gradeLevelCode) {
      toast.error("Select the teacher's grade level.");
      return;
    }

    if (!targetPositionCode) {
      toast.error("Select the teacher's target position.");
      return;
    }

    setIERSubmitting(true);
    try {
      const gradeLevelLabel = getGradeLevelLabel(gradeLevelCode) || null;
      await createIER({
        teacherId: teacher.teacherId,
        gradeLevel: gradeLevelLabel,
        gradeLevelCode,
        targetPositionCode,
        applicationYear: numericYear,
        educationId,
        trainingId,
        experienceId,
        eligibilityId
      });
      toast.success("Teacher added to IER");
      closeIERModal();
      await loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error("create IER", error);
      const message = error?.response?.data?.message || "Failed to create IER entry";
      toast.error(message);
      setIERSubmitting(false);
    }
  }

  async function handleIERRemark(entry, status) {
    if (!entry || !status) return;
    if (remarkUpdatingId) {
      return;
    }

    let note = null;
    if (status !== "pending") {
      const input = window.prompt(`Add a note for marking as ${status.toUpperCase()} (optional):`);
      note = input ? input.trim() : null;
    }

    setRemarkUpdatingId(entry.id);

    try {
      await setIERRemark(entry.id, { status, note });
      toast.success(`Remark updated to ${status.toUpperCase()}`);
      await loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error("set IER remark", error);
      const message = error?.response?.data?.message || "Failed to update remark";
      toast.error(message);
    } finally {
      setRemarkUpdatingId(null);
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
      loadDocuments({ preserveScroll: true });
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
      loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to update experience record");
    }
  }

  async function approveAchievement(id) {
    try {
      await adminReviewAchievement(id, { status: "Approved" });
      toast.success("Achievement approved");
      loadDocuments({ preserveScroll: true });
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
      loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to reject achievement");
    }
  }

  function openAssignmentModal(teacher) {
    const current = assignmentLookup[teacher.teacherId] || teacher.assignment || null;
    setAssignmentModal({
      teacher,
      assessorId: current?.assessorId || ""
    });
  }

  function closeAssignmentModal() {
    if (assignmentActionLoading) return;
    setAssignmentModal(null);
  }

  function handleAssignmentSelection(event) {
    const value = event.target.value;
    const numericValue = Number(value);
    setAssignmentModal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        assessorId: value === "" || Number.isNaN(numericValue) ? "" : numericValue
      };
    });
  }

  async function handleSaveAssignment() {
    if (!assignmentModal) return;
    if (!assignmentModal.assessorId) {
      toast.warn("Select an assessor before saving.");
      return;
    }

    try {
      setAssignmentActionLoading(true);
      const selectedAssessor = assessors.find((item) => item.id === assignmentModal.assessorId);
      await assignTeacherToAssessor({
        teacherId: assignmentModal.teacher.teacherId,
        assessorId: assignmentModal.assessorId
      });
      toast.success(
        selectedAssessor
          ? `Assigned to ${selectedAssessor.email}`
          : "Assignment saved"
      );
      setAssignmentModal(null);
      await loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to save assignment");
    } finally {
      setAssignmentActionLoading(false);
    }
  }

  async function handleRemoveAssignment() {
    if (!assignmentModal) return;
    if (!window.confirm("Remove this assessor assignment?")) return;

    try {
      setAssignmentActionLoading(true);
      await removeDocumentAssignment(assignmentModal.teacher.teacherId);
      toast.success("Assignment removed");
      setAssignmentModal(null);
      await loadDocuments({ preserveScroll: true });
    } catch (error) {
      console.error(error);
      toast.error("Failed to remove assignment");
    } finally {
      setAssignmentActionLoading(false);
    }
  }

  async function openLogsModal(teacher) {
    setLogsModal({ teacher, records: [], loading: true, error: null });
    try {
      const response = await listDocumentActionLogs(teacher.teacherId);
      const records = Array.isArray(response.data) ? response.data : [];
      setLogsModal({ teacher, records, loading: false, error: null });
    } catch (error) {
      console.error(error);
      toast.error("Failed to load audit log");
      const message = error?.response?.status === 403
        ? "You do not have permission to view this audit log."
        : "Unable to load audit log.";
      setLogsModal({ teacher, records: [], loading: false, error: message });
    }
  }

  function closeLogsModal() {
    setLogsModal(null);
  }

  function toggleSectionVisibility(key) {
    setVisibleSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const filteredTeachers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const name = (teacher.name || "").toLowerCase();
      const email = (teacher.email || "").toLowerCase();
      const assessorEmail = (teacher.assignment?.assessor?.email || "").toLowerCase();
      if (query && !name.includes(query) && !email.includes(query) && !assessorEmail.includes(query)) {
        return false;
      }

      const assignment = teacher.assignment;
      if (assignmentFilter === "assigned" && !assignment) {
        return false;
      }

      if (assignmentFilter === "unassigned" && assignment) {
        return false;
      }

      const status = getStatus(teacher);
      if (filter === "all") {
        return true;
      }

      return status === filter;
    });
  }, [teachers, search, filter, assignmentFilter]);

  return (
    <div className="admin-docs-container">
      <h1>Initial Evaluation Submissions</h1>
      <p className="subtitle">Review education records and other supporting documents submitted by teachers.</p>

      <div className="admin-controls">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="filters">
          {STATUS_FILTERS.map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              className={`filter-btn ${filter === statusKey ? "active" : ""}`}
              onClick={() => setFilter(statusKey)}
            >
              {statusKey.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="assignment-filters">
          {ASSIGNMENT_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              className={`filter-btn ${assignmentFilter === option ? "active" : ""}`}
              onClick={() => setAssignmentFilter(option)}
            >
              {ASSIGNMENT_FILTER_LABELS[option]}
            </button>
          ))}
        </div>

        <div className="section-filter">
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
      </div>

      <div className="teacher-doc-list">
        {loading && <p className="empty-section">Loading submissions...</p>}
        {!loading && filteredTeachers.length === 0 && (
          <p className="empty-section">No submissions match the selected filters.</p>
        )}

        {!loading && filteredTeachers.map((teacher) => {
          const status = getStatus(teacher);
          const teacherLabel = teacherDisplay(teacher);
          const educationList = teacher.education || [];
          const eligibilityList = teacher.eligibility || [];
          const trainingList = teacher.training || [];
          const experienceList = teacher.experience || [];
          const ipcrfList = teacher.ipcrf || [];
          const achievementsList = teacher.achievements || [];
          const assignment = teacher.assignment || null;
          const assignmentLabel = assignment
            ? `Assigned to ${assignment.assessor?.email || `Assessor #${assignment.assessorId}`}`
            : "Not assigned";
          const assignmentState = assignment ? "assigned" : "unassigned";
          const ierEntry = teacher.ier || null;
          const approvedEducation = educationList.filter((record) => record.status === "Approved");
          const approvedTraining = trainingList.filter((record) => record.status === "Approved");
          const approvedExperience = experienceList.filter((record) => record.status === "Approved");
          const approvedEligibility = eligibilityList.filter((record) => record.status === "Approved");
          const trainingHoursTotal = sumApprovedTrainingHours(trainingList);
          const experienceYearsTotal = sumApprovedExperienceYears(experienceList);
          const requirementChecks = {
            education: approvedEducation.length > 0,
            training: approvedTraining.length > 0,
            experience: approvedExperience.length > 0,
            eligibility: approvedEligibility.length > 0
          };
          const missingRequirements = Object.entries(requirementChecks)
            .filter(([, ready]) => !ready)
            .map(([key]) => key);
          const canCreateIER = !ierEntry && missingRequirements.length === 0;
          const remarkBadge = ierEntry ? ierEntry.remarkStatus : null;
          const trainingHoursSelectedRaw = ierEntry?.trainingHoursTotal ?? trainingHoursTotal;
          const parsedTrainingHours = Number(trainingHoursSelectedRaw);
          const trainingHoursSelected = Number.isFinite(parsedTrainingHours) ? parsedTrainingHours : trainingHoursTotal;
          const experienceYearsSelectedRaw = ierEntry?.experienceYearsTotal ?? experienceYearsTotal;
          const parsedExperienceYears = Number(experienceYearsSelectedRaw);
          const experienceYearsSelected = Number.isFinite(parsedExperienceYears) ? parsedExperienceYears : experienceYearsTotal;
          const latestApprovedIpcrf = ipcrfList.find((record) => (record.status || "").toLowerCase() === "approved");
          const performanceStatus = ierEntry?.performanceStatus || derivePerformanceStatus(latestApprovedIpcrf?.rating);
          const performanceRating = latestApprovedIpcrf?.rating != null ? formatRating(latestApprovedIpcrf.rating) : null;
          const performanceYear = latestApprovedIpcrf?.year;
          const readinessItems = [
            {
              key: "education",
              label: "Education",
              ready: requirementChecks.education,
              value: approvedEducation.length ? `${approvedEducation.length} approved` : "Awaiting approval"
            },
            {
              key: "training",
              label: "Training",
              ready: requirementChecks.training,
              value: `${approvedTraining.length} approved`,
              extra: `${trainingHoursSelected} hr${Number(trainingHoursSelected) === 1 ? "" : "s"}`
            },
            {
              key: "experience",
              label: "Experience",
              ready: requirementChecks.experience,
              value: `${approvedExperience.length} approved`,
              extra: `${experienceYearsSelected.toFixed(2)} yrs`
            },
            {
              key: "eligibility",
              label: "Eligibility",
              ready: requirementChecks.eligibility,
              value: approvedEligibility.length ? `${approvedEligibility.length} approved` : "Awaiting approval"
            },
            {
              key: "performance",
              label: "Performance",
              ready: performanceStatus && performanceStatus !== "Not evaluated",
              value: performanceStatus || "Not evaluated",
              extra: performanceRating ? `${performanceRating}${performanceYear ? ` • SY ${performanceYear}` : ""}` : null
            }
          ];
          const selectedRecords = ierEntry
            ? [
                {
                  key: "education",
                  label: "Education",
                  value: formatSelectedEducation(ierEntry.selectedEducation)
                },
                {
                  key: "training",
                  label: "Training",
                  value: formatSelectedTraining(ierEntry.selectedTraining)
                },
                {
                  key: "experience",
                  label: "Experience",
                  value: formatSelectedExperience(ierEntry.selectedExperience)
                },
                {
                  key: "eligibility",
                  label: "Eligibility",
                  value: formatSelectedEligibility(ierEntry.selectedEligibility)
                }
              ].filter((record) => Boolean(record.value))
            : [];
          const remarkDetails = ierEntry?.remarkNote
            ? `${ierEntry.remarkAuthor?.email || "Admin"}${ierEntry.remarkedAt ? ` • ${formatDateTime(ierEntry.remarkedAt)}` : ""}: ${ierEntry.remarkNote}`
            : null;

          return (
            <div key={teacher.teacherId} className="teacher-collapse-card">
              <div className="teacher-header" onClick={() => toggleExpand(teacher.teacherId)}>
                <div className="teacher-header-info">
                  <h3>{teacherLabel}</h3>
                  <p className="teacher-id">Employee ID: {teacher.employeeId || teacher.teacherId || "--"}</p>
                  <div className="assignment-chip-row">
                    <span className={`assignment-tag ${assignmentState}`}>{assignmentLabel}</span>
                  </div>
                </div>
                <div className="teacher-header-meta">
                  <span className={`status-badge ${status}`}>{status.toUpperCase()}</span>
                  <button
                    type="button"
                    className="assignment-btn"
                    onClick={(event) => {
                      event.stopPropagation();
                      openAssignmentModal(teacher);
                    }}
                  >
                    {assignment ? "Reassign" : "Assign"}
                  </button>
                  <button
                    type="button"
                    className="logs-btn"
                    onClick={(event) => {
                      event.stopPropagation();
                      openLogsModal(teacher);
                    }}
                  >
                    Audit Log
                  </button>
                </div>
              </div>

              {expanded[teacher.teacherId] && (
                <div className="teacher-body">
                  <div className="ier-summary-card">
                    <div className="ier-summary-header">
                      <div>
                        <h4>Initial Evaluation Result</h4>
                        {ierEntry ? (
                          <p className="ier-summary-subtitle">
                            Application Code: <strong>{ierEntry.applicationCode}</strong>
                          </p>
                        ) : (
                          <p className="ier-summary-subtitle">Teacher is not yet listed in the IER.</p>
                        )}
                      </div>
                      <div className={`ier-status-badge status-${(remarkBadge || "pending").toLowerCase()}`}>
                        {ierEntry ? remarkBadge?.toUpperCase() : "NOT LISTED"}
                      </div>
                    </div>
                    {ierEntry ? (
                      <div className="ier-meta-row">
                        <span className="ier-meta-chip">Position: {ierEntry.targetPosition || "--"}</span>
                        <span className="ier-meta-chip">Level: {ierEntry.gradeLevel || ierEntry.gradeLevelCode || "--"}</span>
                        <span className="ier-meta-chip">SY: {ierEntry.applicationYear || "--"}</span>
                        <span className="ier-meta-chip">Sequence: {ierEntry.sequenceNumber || "--"}</span>
                      </div>
                    ) : (
                      <div className="ier-meta-row">
                        <span className="ier-meta-chip muted">Approve all requirements to enable IER creation.</span>
                      </div>
                    )}
                    <div className="ier-summary-grid">
                      {readinessItems.map((item) => (
                        <div key={item.key} className={`ier-summary-item ${item.ready ? "ready" : "missing"}`}>
                          <span className="ier-summary-label">{item.label}</span>
                          <span className="ier-summary-value">{item.value}</span>
                          {item.extra && <span className="ier-summary-extra">{item.extra}</span>}
                          <span className={`ier-readiness-pill ${item.ready ? "ready" : "missing"}`}>
                            {item.ready ? "Ready" : "Missing"}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="ier-summary-actions">
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          if (missingRequirements.length) {
                            toast.info(`Cannot create IER yet. Missing: ${missingRequirements.join(", ")}`);
                            return;
                          }
                          openIERModal({
                            teacher,
                            approvedEducation,
                            approvedTraining,
                            approvedExperience,
                            approvedEligibility,
                            trainingHoursTotal,
                            experienceYearsTotal
                          });
                        }}
                        disabled={!canCreateIER}
                      >
                        {ierEntry ? "Already in IER" : "Create IER"}
                      </button>
                      {ierEntry && (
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
                      )}
                    </div>
                    {remarkDetails && (
                      <p className="ier-remark-note">{remarkDetails}</p>
                    )}
                    {!ierEntry && missingRequirements.length > 0 && (
                      <div className="ier-requirements-hint">
                        <span>Pending requirements:</span>
                        <ul>
                          {missingRequirements.map((item) => {
                            const match = readinessItems.find((entry) => entry.key === item);
                            return <li key={item}>{match ? match.label : item}</li>;
                          })}
                        </ul>
                      </div>
                    )}
                    {ierEntry && selectedRecords.length > 0 && (
                      <div className="ier-selected-records">
                        <h5>Selected Records</h5>
                        <div className="ier-selected-list">
                          {selectedRecords.map((item) => (
                            <div key={item.key} className="ier-selected-row">
                              <span className="ier-selected-label">{item.label}</span>
                              <span className="ier-selected-value">{item.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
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
                                      type="button"
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewEducation(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                                      type="button"
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewEligibility(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                                      type="button"
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewTraining(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                                      type="button"
                                      className="doc-btn view-btn"
                                      onClick={() => evidence.openEvidence(record.evidenceLink)}
                                    >
                                      View
                                    </button>
                                    <button
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => reviewExperience(record.id, "Approved")}
                                      disabled={record.status === "Approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                              const metricHighlights = buildMetricHighlights(record);

                              return (
                                <div key={record.id} className="doc-row">
                                  <div className="performance-summary">
                                    <p className="doc-title">School Year {record.year}</p>
                                    <p className="doc-meta">Final Rating: {ratingText}</p>
                                    <p className="doc-meta">Adjectival Rating: {adjective}</p>
                                    <p className="doc-meta">Performance Status: {statusLabel}</p>
                                    {metricHighlights.length > 0 && (
                                      <p className="doc-meta metrics-summary">{formatMetricSummary(metricHighlights)}</p>
                                    )}
                                    {record.admin_notes && (
                                      <p className="admin-note-text">Admin notes: {record.admin_notes}</p>
                                    )}
                                  </div>
                                  <span className={`doc-status ${statusClass}`}>{reviewStatus}</span>
                                  <div className="doc-actions">
                                    <button
                                      type="button"
                                      className="doc-btn metrics-btn"
                                      onClick={() => openMetricsModal(teacher, record)}
                                    >
                                      Metrics
                                    </button>
                                    <button
                                      type="button"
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
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => approvePerformance(record.id)}
                                      disabled={record.status === "approved"}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                              const status = (achievement.status || "Pending").toUpperCase();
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
                                  <span className={`doc-status ${statusClass}`}>{status}</span>
                                  <div className="doc-actions">
                                    <button
                                      type="button"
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
                                      type="button"
                                      className="doc-btn approve-btn"
                                      onClick={() => approveAchievement(achievement.id)}
                                      disabled={isApproved}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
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
                    ];

                    const activeSections = sections.filter((section) => visibleSections[section.key]);

                    if (!activeSections.length) {
                      return <p className="empty-section">No sections selected. Enable a section above to view submissions.</p>;
                    }

                    return activeSections.map((section, index) => (
                      <div key={section.key}>
                        <div className="section-block">
                          <h4>{section.title}</h4>
                          {section.content()}
                        </div>
                        {index < activeSections.length - 1 && <hr className="section-divider" />}
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {metricsModal && (
        <div className="modal-backdrop" onClick={closeMetricsModal}>
          <div
            className="modal-content metrics-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Update IPCRF Metrics</h2>
              <button type="button" className="modal-close" onClick={closeMetricsModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Teacher: <strong>{teacherDisplay(metricsModal.teacher)}</strong>
              </p>
              <p className="modal-description">School Year: <strong>{metricsModal.record.year}</strong></p>
              <div className="metrics-group-wrapper">
                {METRIC_GROUPS.map((group) => (
                  <div key={`${group.type}-${group.rating}`} className="metrics-group">
                    <h4>{group.type} at {group.rating}</h4>
                    <div className="metrics-grid">
                      {group.fields.map((field) => (
                        <label key={field.formKey} className="modal-label">
                          <span>{field.label}</span>
                          <input
                            type="number"
                            min="0"
                            className="modal-input"
                            value={metricsModal.form[field.formKey] ?? ""}
                            onChange={(event) => updateMetricsField(field.formKey, event.target.value)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <p className="modal-helper">Leave a field blank if it does not apply.</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="modal-secondary-btn" onClick={closeMetricsModal} disabled={metricsSubmitting}>
                Cancel
              </button>
              <button
                type="button"
                className="modal-primary-btn"
                onClick={submitMetricsModal}
                disabled={metricsSubmitting}
              >
                {metricsSubmitting ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {ierModal && (
        <div className="modal-backdrop" onClick={closeIERModal}>
          <div
            className="modal-content ier-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Create IER Entry</h2>
              <button
                type="button"
                className="modal-close"
                onClick={closeIERModal}
                disabled={ierSubmitting}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Teacher: <strong>{teacherDisplay(ierModal.teacher)}</strong>
              </p>

              <div className="ier-modal-grid">
                <label className="modal-label">
                  Grade Level
                  <select
                    className="modal-select"
                    value={ierModal.form.gradeLevelCode}
                    onChange={(event) => handleIERFormChange("gradeLevelCode", event.target.value)}
                    disabled={ierSubmitting}
                  >
                    <option value="">Select grade level</option>
                    {GRADE_LEVEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="modal-label">
                  Target Position
                  <select
                    className="modal-select"
                    value={ierModal.form.targetPositionCode}
                    onChange={(event) => handleIERFormChange("targetPositionCode", event.target.value)}
                    disabled={ierSubmitting}
                  >
                    <option value="">Select target position</option>
                    {POSITION_TITLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="modal-label">
                  Application Year
                  <input
                    type="number"
                    className="modal-input"
                    value={ierModal.form.applicationYear}
                    onChange={(event) => handleIERFormChange("applicationYear", event.target.value)}
                    disabled={ierSubmitting}
                  />
                </label>
              </div>

              <hr className="modal-divider" />

              <label className="modal-label">
                Education to Display
                <select
                  className="modal-select"
                  value={ierModal.form.educationId}
                  onChange={(event) => handleIERFormChange("educationId", Number(event.target.value))}
                  disabled={ierSubmitting}
                >
                  {ierModal.options.education.map((record) => (
                    <option key={record.id} value={record.id}>
                      {record.level} — {record.degreeTitle} ({record.school})
                    </option>
                  ))}
                </select>
              </label>

              <label className="modal-label">
                Training to Display
                <select
                  className="modal-select"
                  value={ierModal.form.trainingId}
                  onChange={(event) => handleIERFormChange("trainingId", Number(event.target.value))}
                  disabled={ierSubmitting}
                >
                  {ierModal.options.training.map((record) => (
                    <option key={record.id} value={record.id}>
                      {record.title} • {record.hours} hrs ({formatDate(record.startDate)} - {formatDate(record.endDate)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="modal-label">
                Experience to Display
                <select
                  className="modal-select"
                  value={ierModal.form.experienceId}
                  onChange={(event) => handleIERFormChange("experienceId", Number(event.target.value))}
                  disabled={ierSubmitting}
                >
                  {ierModal.options.experience.map((record) => {
                    const years = calculateExperienceYears(record).toFixed(2);
                    return (
                      <option key={record.id} value={record.id}>
                        {record.positionTitle} • {record.employerName} ({years} yrs)
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="modal-label">
                Eligibility to Display
                <select
                  className="modal-select"
                  value={ierModal.form.eligibilityId}
                  onChange={(event) => handleIERFormChange("eligibilityId", Number(event.target.value))}
                  disabled={ierSubmitting}
                >
                  {ierModal.options.eligibility.map((record) => (
                    <option key={record.id} value={record.id}>
                      {record.eligibilityType} • {record.examinationDate ? formatDate(record.examinationDate) : "Date n/a"}
                    </option>
                  ))}
                </select>
              </label>

              <div className="ier-modal-totals">
                <div>
                  <span className="ier-total-label">Total Approved Training Hours</span>
                  <strong>{ierModal.totals.trainingHours}</strong>
                </div>
                <div>
                  <span className="ier-total-label">Total Approved Experience Years</span>
                  <strong>{ierModal.totals.experienceYears.toFixed(2)}</strong>
                </div>
              </div>

              <p className="modal-helper">Application code will be generated automatically based on the selected fields.</p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="modal-secondary-btn"
                onClick={closeIERModal}
                disabled={ierSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-primary-btn"
                onClick={handleCreateIER}
                disabled={ierSubmitting}
              >
                {ierSubmitting ? "Creating..." : "Create IER"}
              </button>
            </div>
          </div>
        </div>
      )}

      {assignmentModal && (
        <div className="modal-backdrop" onClick={closeAssignmentModal}>
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Assign Assessor</h2>
              <button
                type="button"
                className="modal-close"
                onClick={closeAssignmentModal}
                disabled={assignmentActionLoading}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Teacher: <strong>{teacherDisplay(assignmentModal.teacher)}</strong>
              </p>
              <label className="modal-label" htmlFor="assessor-select">
                Assessor
              </label>
              <select
                id="assessor-select"
                className="modal-select"
                value={assignmentModal.assessorId === "" ? "" : String(assignmentModal.assessorId)}
                onChange={handleAssignmentSelection}
                disabled={assignmentActionLoading}
              >
                <option value="">Select an assessor</option>
                {assessors.map((assessor) => (
                  <option key={assessor.id} value={assessor.id}>
                    {assessor.email}
                  </option>
                ))}
              </select>
              {!assessors.length && (
                <p className="modal-helper">No assessor accounts found. Please add assessors before assigning.</p>
              )}
              {currentAssignmentModal && (
                <p className="modal-helper">
                  Currently assigned to {currentAssignmentModal.assessor?.email || `Assessor #${currentAssignmentModal.assessorId}`}
                </p>
              )}
            </div>
            <div className="modal-footer">
              {currentAssignmentModal && (
                <button
                  type="button"
                  className="modal-danger-btn"
                  onClick={handleRemoveAssignment}
                  disabled={assignmentActionLoading}
                >
                  {assignmentActionLoading ? "Removing..." : "Unassign"}
                </button>
              )}
              <div className="modal-footer-spacer" />
              <button
                type="button"
                className="modal-secondary-btn"
                onClick={closeAssignmentModal}
                disabled={assignmentActionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-primary-btn"
                onClick={handleSaveAssignment}
                disabled={assignmentActionLoading || !assignmentModal.assessorId}
              >
                {assignmentActionLoading ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {logsModal && (
        <div className="modal-backdrop" onClick={closeLogsModal}>
          <div
            className="modal-content modal-logs"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Audit Log</h2>
              <button type="button" className="modal-close" onClick={closeLogsModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Teacher: <strong>{teacherDisplay(logsModal.teacher)}</strong>
              </p>
              {logsModal.loading ? (
                <p className="modal-empty">Loading...</p>
              ) : logsModalError ? (
                <p className="modal-empty">{logsModalError}</p>
              ) : logsModalRecords.length === 0 ? (
                <p className="modal-empty">No audit log entries yet.</p>
              ) : (
                <ul className="audit-log-list">
                  {logsModalRecords.map((entry, index) => {
                    const actorEmail = entry.actor?.email || "Unknown user";
                    const actorRole = entry.actorRole || entry.actor?.roleId || "unknown";
                    return (
                      <li key={entry.id || `${entry.teacherId}-${index}`}
                        className="audit-log-entry"
                      >
                        <div className="audit-log-meta">
                          <span className="audit-log-action">{entry.action}</span>
                          <span className="audit-log-section">{entry.section}</span>
                        </div>
                        <div className="audit-log-details">
                          <p>{entry.details || "No additional details"}</p>
                          <small>
                            {formatDateTime(entry.createdAt)} • {actorEmail} ({actorRole})
                          </small>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="modal-footer modal-footer-single">
              <button type="button" className="modal-primary-btn" onClick={closeLogsModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {evidence.modal}
    </div>
  );
}
