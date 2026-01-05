import "./AdminApplications.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
<<<<<<< HEAD
  listAnnouncements,
  listApplications,
  updateApplicationStatus
} from "../../services/announcementsApi";
import { listIER } from "../../services/ierApi";

const STATUS_OPTIONS = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" }
];

function formatDate(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
=======
  listApplications,
  markApplicationDecision
} from "../../services/announcementsApi";
import { getTeacherDocumentBundle } from "../../services/documentAssignmentsApi";
import { listIER } from "../../services/ierApi";

const ANNOUNCEMENT_STATUS_FILTERS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" }
];

const APPLICATION_STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "submitted", label: "Submitted" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" }
];

const DEFAULT_PAGINATION = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 1
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const APPLICATION_STATUS_ORDER = ["submitted", "accepted", "rejected"];

function formatDate(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString(undefined, {
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

<<<<<<< HEAD
function levelLabel(level) {
  if (!level) return "";
  switch (level) {
    case "ES":
      return "Elementary";
    case "JHS":
      return "Junior High";
    case "SHS":
      return "Senior High";
    case "SPED":
      return "SPED";
    case "ALS":
      return "ALS";
    default:
      return level;
  }
=======
function formatDateTime(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString();
}

function formatApplicantName(teacher) {
  if (!teacher) return "--";
  if (teacher.fullName) return teacher.fullName;
  const parts = [teacher.firstName, teacher.middleName, teacher.lastName].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return teacher.email || "--";
}

function formatNumber(value) {
  if (value == null) return "--";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "--";
  return numeric.toFixed(2);
}

function normalizeTeacherBundle(bundle) {
  if (!bundle) return {
    teacher: null,
    education: [],
    eligibility: [],
    training: [],
    experience: [],
    achievements: [],
    ipcrf: []
  };

  const education = Array.isArray(bundle.education) ? [...bundle.education] : [];
  const eligibility = Array.isArray(bundle.eligibility) ? [...bundle.eligibility] : [];
  const training = Array.isArray(bundle.training) ? [...bundle.training] : [];
  const experience = Array.isArray(bundle.experience) ? [...bundle.experience] : [];
  const achievements = Array.isArray(bundle.achievements) ? [...bundle.achievements] : [];
  const ipcrf = Array.isArray(bundle.ipcrf) ? [...bundle.ipcrf] : [];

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
    teacher: bundle.teacher || null,
    education,
    eligibility,
    training,
    experience,
    achievements,
    ipcrf
  };
}

function filterApproved(records = []) {
  return records.filter((record) => (record.status || "").toLowerCase() === "approved");
}

function sumApprovedTrainingHours(records = []) {
  return records
    .filter((record) => (record.status || "").toLowerCase() === "approved")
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
    .filter((record) => (record.status || "").toLowerCase() === "approved")
    .reduce((total, record) => total + calculateExperienceYears(record), 0);
}

function buildReadinessItems({
  education,
  training,
  experience,
  eligibility,
  ipcrf,
  ierEntry
}) {
  const approvedEducation = filterApproved(education);
  const approvedTraining = filterApproved(training);
  const approvedExperience = filterApproved(experience);
  const approvedEligibility = filterApproved(eligibility);
  const trainingHours = sumApprovedTrainingHours(training);
  const experienceYears = sumApprovedExperienceYears(experience);
  const latestApprovedIpcrf = [...ipcrf].reverse().find((record) => (record.status || "").toLowerCase() === "approved") || null;
  const latestAnyIpcrf = ipcrf.length ? ipcrf[ipcrf.length - 1] : null;
  const performanceSource = latestApprovedIpcrf || latestAnyIpcrf;
  const performanceStatus = ierEntry?.performanceStatus
    || (performanceSource ? (Number(performanceSource.rating) >= 2.5 ? "MET" : "NOT MET") : "Not evaluated");
  const performanceRating = performanceSource?.rating != null ? formatNumber(performanceSource.rating) : null;
  const performanceYear = performanceSource?.year;

  const items = [
    {
      key: "education",
      label: "Education",
      ready: approvedEducation.length > 0,
      value: approvedEducation.length ? `${approvedEducation.length} approved` : "Awaiting approval"
    },
    {
      key: "training",
      label: "Training",
      ready: approvedTraining.length > 0,
      value: `${approvedTraining.length} approved`,
      extra: `${trainingHours} hr${Number(trainingHours) === 1 ? "" : "s"}`
    },
    {
      key: "experience",
      label: "Experience",
      ready: approvedExperience.length > 0,
      value: `${approvedExperience.length} approved`,
      extra: `${experienceYears.toFixed(2)} yrs`
    },
    {
      key: "eligibility",
      label: "Eligibility",
      ready: approvedEligibility.length > 0,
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

  const missing = items.filter((item) => !item.ready && item.key !== "performance").map((item) => item.key);

  return {
    items,
    missing,
    approvedEducation,
    approvedTraining,
    approvedExperience,
    approvedEligibility,
    trainingHours,
    experienceYears,
    latestApprovedIpcrf
  };
}

function formatEducationOption(record) {
  if (!record) return "";
  const label = [record.level, record.degreeTitle].filter(Boolean).join(" — ");
  const school = record.school ? ` @ ${record.school}` : "";
  const year = record.yearGraduated ? ` (${record.yearGraduated})` : "";
  return `${label}${school}${year}` || `Education #${record.id}`;
}

function formatTrainingOption(record) {
  if (!record) return "";
  const hours = record.hours != null ? ` • ${record.hours} hr${Number(record.hours) === 1 ? "" : "s"}` : "";
  return `${record.title || "Training"}${record.provider ? ` • ${record.provider}` : ""}${hours}` || `Training #${record.id}`;
}

function formatExperienceOption(record) {
  if (!record) return "";
  const role = record.positionTitle || record.experienceType || "Experience";
  const employer = record.employerName ? ` @ ${record.employerName}` : "";
  const start = record.startDate ? new Date(record.startDate) : null;
  const end = record.endDate ? new Date(record.endDate) : null;
  const startLabel = start && !Number.isNaN(start.getTime()) ? start.getFullYear() : null;
  const endLabel = record.isCurrent ? "Present" : end && !Number.isNaN(end.getTime()) ? end.getFullYear() : null;
  const range = startLabel ? ` • ${startLabel}${endLabel ? `-${endLabel}` : ""}` : "";
  return `${role}${employer}${range}` || `Experience #${record.id}`;
}

function formatEligibilityOption(record) {
  if (!record) return "";
  const examDate = record.examinationDate ? new Date(record.examinationDate) : null;
  const examYear = examDate && !Number.isNaN(examDate.getTime()) ? examDate.getFullYear() : null;
  const rating = record.rating != null ? ` • Rating ${record.rating}` : "";
  return `${record.eligibilityType || "Eligibility"}${examYear ? ` (${examYear})` : ""}${rating}` || `Eligibility #${record.id}`;
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
}

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
<<<<<<< HEAD
  const [announcements, setAnnouncements] = useState([]);
  const [ierEntries, setIerEntries] = useState({});
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ status: "all", announcementId: "all", search: "" });
  const [decisionModal, setDecisionModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    try {
      const response = await listAnnouncements();
      const data = Array.isArray(response.data) ? response.data : [];
      setAnnouncements(data);
    } catch (error) {
      console.error("admin announcement list", error);
      toast.error(error?.response?.data?.message || "Failed to load announcements");
    }
  }, []);

  const { status, announcementId, search } = filters;

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (status !== "all") params.status = status;
      if (announcementId !== "all") params.announcementId = announcementId;
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.search = trimmedSearch;

      const response = await listApplications(params);
      const data = Array.isArray(response.data) ? response.data : [];
      setApplications(data);

      const teacherIds = [...new Set(data.map((item) => item.teacherId))];
      if (teacherIds.length) {
        try {
          const summaryResponse = await listIER({ teacherIds: teacherIds.join(","), view: "summary" });
          const summaryData = Array.isArray(summaryResponse.data) ? summaryResponse.data : [];
          const map = summaryData.reduce((acc, entry) => {
            acc[entry.teacherId] = entry;
            return acc;
          }, {});
          setIerEntries(map);
        } catch (error) {
          console.error("ier summary load", error);
          toast.error(error?.response?.data?.message || "Failed to load IER summaries");
          setIerEntries({});
        }
      } else {
        setIerEntries({});
      }
    } catch (error) {
      console.error("admin applications list", error);
      toast.error(error?.response?.data?.message || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, [announcementId, search, status]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const grouped = useMemo(() => {
    const groups = new Map();
    applications.forEach((application) => {
      const key = application.announcementId;
      if (!groups.has(key)) {
        groups.set(key, {
          announcement: application.announcement,
          applications: []
        });
      }
      groups.get(key).applications.push(application);
    });

    return Array.from(groups.values()).sort((a, b) => {
      const deadlineA = a.announcement?.deadline ? new Date(a.announcement.deadline) : null;
      const deadlineB = b.announcement?.deadline ? new Date(b.announcement.deadline) : null;
      if (deadlineA && deadlineB) return deadlineA - deadlineB;
      if (deadlineA) return -1;
      if (deadlineB) return 1;
      return (a.announcement?.id || 0) - (b.announcement?.id || 0);
    });
  }, [applications]);

  function openDecisionModal(application, nextStatus) {
    setDecisionModal({ application, status: nextStatus, note: "" });
  }

  async function submitDecision(event) {
    event.preventDefault();
    if (!decisionModal) return;
    try {
      setSaving(true);
      await updateApplicationStatus(decisionModal.application.id, {
        status: decisionModal.status,
        note: decisionModal.note || undefined
      });
      toast.success("Application status updated");
      setDecisionModal(null);
      await loadApplications();
    } catch (error) {
      console.error("update application status", error);
      toast.error(error?.response?.data?.message || "Failed to update application status");
    } finally {
      setSaving(false);
=======
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ status: "open", search: "" });
  const [applicationStatus, setApplicationStatus] = useState("all");
  const [page, setPage] = useState(DEFAULT_PAGINATION.page);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGINATION.pageSize);
  const [paginationMeta, setPaginationMeta] = useState({ total: 0, totalPages: 1 });
  const [announcementStats, setAnnouncementStats] = useState({});
  const [statusTotals, setStatusTotals] = useState({ submitted: 0, accepted: 0, rejected: 0, total: 0 });
  const [modal, setModal] = useState(null);

  const { status: announcementStatusFilter, search: searchFilter } = filters;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        pageSize
      };

      if (applicationStatus !== "all") {
        params.status = applicationStatus;
      }

      if (announcementStatusFilter !== "all") {
        params.announcementStatus = announcementStatusFilter;
      }

      const trimmedSearch = searchFilter.trim();
      if (trimmedSearch) {
        params.search = trimmedSearch;
      }

      const response = await listApplications(params);
      const payload = response?.data || {};
      const data = Array.isArray(payload.data) ? payload.data : [];
      const meta = payload.meta || {};

      setApplications(data);
      setPaginationMeta({
        total: meta.total ?? data.length,
        totalPages: meta.totalPages ?? 1
      });
      if (meta.page && meta.page !== page) {
        setPage(meta.page);
      }
      if (meta.pageSize && meta.pageSize !== pageSize) {
        setPageSize(meta.pageSize);
      }
      setAnnouncementStats(meta.announcementStats || {});
      setStatusTotals(meta.statusTotals || { submitted: 0, accepted: 0, rejected: 0, total: meta.total ?? data.length });
    } catch (error) {
      console.error("admin applications load", error);
      toast.error("Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, [applicationStatus, announcementStatusFilter, page, pageSize, searchFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applicationsByAnnouncement = useMemo(() => {
    const map = new Map();
    applications.forEach((application) => {
      const list = map.get(application.announcementId) || [];
      list.push(application);
      map.set(application.announcementId, list);
    });
    map.forEach((list, key) => {
      list.sort((a, b) => {
        const statusIndexA = APPLICATION_STATUS_ORDER.indexOf(a.status);
        const statusIndexB = APPLICATION_STATUS_ORDER.indexOf(b.status);
        if (statusIndexA !== statusIndexB) {
          return statusIndexA - statusIndexB;
        }
        return new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0);
      });
    });
    return map;
  }, [applications]);

  const announcementCards = useMemo(() => {
    const entries = [];
    applicationsByAnnouncement.forEach((apps, announcementId) => {
      if (!apps.length) {
        return;
      }
      const first = apps[0];
      const announcement = first?.announcement || null;
      const fallbackStats = {
        total: apps.length,
        submitted: apps.filter((app) => app.status === "submitted").length,
        accepted: apps.filter((app) => app.status === "accepted").length,
        rejected: apps.filter((app) => app.status === "rejected").length
      };
      const mergedStats = announcementStats[announcementId]
        ? {
            total: announcementStats[announcementId].total ?? fallbackStats.total,
            submitted: announcementStats[announcementId].submitted ?? fallbackStats.submitted,
            accepted: announcementStats[announcementId].accepted ?? fallbackStats.accepted,
            rejected: announcementStats[announcementId].rejected ?? fallbackStats.rejected
          }
        : fallbackStats;

      entries.push({
        announcementId,
        announcement,
        applications: apps,
        stats: mergedStats
      });
    });

    const statusOrdering = { open: 0, closed: 1, archived: 2 };

    entries.sort((a, b) => {
      const statusA = statusOrdering[a.announcement?.status] ?? 99;
      const statusB = statusOrdering[b.announcement?.status] ?? 99;
      if (statusA !== statusB) {
        return statusA - statusB;
      }
      const deadlineA = a.announcement?.deadline ? new Date(a.announcement.deadline).getTime() : Infinity;
      const deadlineB = b.announcement?.deadline ? new Date(b.announcement.deadline).getTime() : Infinity;
      if (deadlineA !== deadlineB) {
        return deadlineA - deadlineB;
      }
      return (b.announcement?.id || 0) - (a.announcement?.id || 0);
    });

    return entries;
  }, [announcementStats, applicationsByAnnouncement]);

  const emptyState = !loading && paginationMeta.total === 0;

  const startIndex = paginationMeta.total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = paginationMeta.total === 0 ? 0 : Math.min(startIndex + pageSize - 1, paginationMeta.total);

  function updateFilter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function updateApplicationStatusFilter(value) {
    setApplicationStatus(value);
    setPage(1);
  }

  function changePage(newPage) {
    if (newPage < 1 || newPage > paginationMeta.totalPages || newPage === page) {
      return;
    }
    setPage(newPage);
  }

  function changePageSize(newSize) {
    const size = Math.max(1, Number(newSize) || DEFAULT_PAGINATION.pageSize);
    if (size === pageSize) {
      return;
    }
    setPageSize(size);
    setPage(1);
  }

  function closeModal() {
    setModal(null);
  }

  async function openApplication(application) {
    setModal({
      application,
      loading: true,
      bundle: null,
      ierEntry: null,
      readiness: null,
      selection: {
        educationId: "",
        trainingId: "",
        experienceId: "",
        eligibilityId: "",
        applicationYear: application.applicationYear ? String(application.applicationYear) : String(new Date().getFullYear())
      },
      decisionLoading: false,
      error: null
    });

    try {
      const bundleResponse = await getTeacherDocumentBundle(application.teacherId);
      const bundle = normalizeTeacherBundle(bundleResponse.data || {});

      let ierEntry = null;
      try {
        const ierResponse = await listIER({ teacherIds: String(application.teacherId), view: "summary" });
        const entries = Array.isArray(ierResponse.data) ? ierResponse.data : [];
        ierEntry = entries.length ? entries[0] : null;
      } catch (ierError) {
        console.error("admin applications load ier", ierError);
      }

      const readiness = buildReadinessItems({
        education: bundle.education,
        training: bundle.training,
        experience: bundle.experience,
        eligibility: bundle.eligibility,
        ipcrf: bundle.ipcrf,
        ierEntry
      });

      setModal((previous) => {
        if (!previous) return previous;
        const defaults = {
          educationId: readiness.approvedEducation[0]?.id ? String(readiness.approvedEducation[0].id) : "",
          trainingId: readiness.approvedTraining[0]?.id ? String(readiness.approvedTraining[0].id) : "",
          experienceId: readiness.approvedExperience[0]?.id ? String(readiness.approvedExperience[0].id) : "",
          eligibilityId: readiness.approvedEligibility[0]?.id ? String(readiness.approvedEligibility[0].id) : "",
          applicationYear:
            previous.selection?.applicationYear?.toString() ||
            (application.applicationYear ? String(application.applicationYear) : String(new Date().getFullYear()))
        };
        return {
          ...previous,
          loading: false,
          bundle,
          ierEntry,
          readiness,
          selection: defaults
        };
      });
    } catch (error) {
      console.error("admin application detail", error);
      toast.error("Failed to load teacher records");
      setModal((previous) => previous ? { ...previous, loading: false, error: "Unable to load teacher documents." } : previous);
    }
  }

  function updateSelection(field, value) {
    setModal((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        selection: {
          ...previous.selection,
          [field]: value
        }
      };
    });
  }

  async function handleDecision(status) {
    if (!modal || !modal.application) return;
    if (modal.decisionLoading) return;

    const application = modal.application;

    if (status === "accepted") {
      const requiredFields = ["educationId", "trainingId", "experienceId", "eligibilityId"];
      const missingSelections = requiredFields.filter((field) => !modal.selection[field]);
      if (missingSelections.length) {
        toast.error("Select approved records for all requirement types before accepting.");
        return;
      }
    }

    if (status === "rejected") {
      const confirmed = window.confirm("Reject this application? This cannot be undone.");
      if (!confirmed) {
        return;
      }
    }

    try {
      setModal((previous) => previous ? { ...previous, decisionLoading: true } : previous);

      if (status === "accepted") {
        const payload = {
          status,
          selection: {
            educationId: Number(modal.selection.educationId),
            trainingId: Number(modal.selection.trainingId),
            experienceId: Number(modal.selection.experienceId),
            eligibilityId: Number(modal.selection.eligibilityId),
            applicationYear:
              Number(modal.selection.applicationYear) ||
              application.applicationYear ||
              new Date().getFullYear()
          }
        };
        await markApplicationDecision(application.id, payload);
        toast.success("Application accepted");
      } else {
        await markApplicationDecision(application.id, { status });
        toast.success("Application rejected");
      }

      closeModal();
      await loadData();
    } catch (error) {
      console.error("admin application decision", error);
      const message = error?.response?.data?.message || "Failed to update application";
      toast.error(message);
      setModal((previous) => previous ? { ...previous, decisionLoading: false } : previous);
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
    }
  }

  return (
    <div className="admin-applications-page">
      <header className="page-header">
        <div>
          <h1>Applications</h1>
<<<<<<< HEAD
          <p>Review teacher applications grouped by announcement. Update their statuses and track codes with ease.</p>
        </div>
      </header>

      <section className="filters-section">
        <div className="filters-grid">
          <label>
            <span>Announcement</span>
            <select
              value={filters.announcementId}
              onChange={(event) => setFilters((prev) => ({ ...prev, announcementId: event.target.value }))}
            >
              <option value="all">All announcements</option>
              {announcements.map((announcement) => (
                <option key={announcement.id} value={announcement.id}>
                  {announcement.position?.title || "Position"} • {announcement.school}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
            >
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Search</span>
            <input
              type="text"
              placeholder="Search code, teacher email, or school"
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            />
          </label>
        </div>
      </section>

      <section className="results-section">
        {loading ? (
          <p>Loading applications...</p>
        ) : !grouped.length ? (
          <p className="empty">No applications found for the selected filters.</p>
        ) : (
          grouped.map((group) => (
            <article key={group.announcement?.id || Math.random()} className="announcement-block">
              <header className="announcement-header">
                <div>
                  <h2>{group.announcement?.position?.title || "Untitled position"}</h2>
                  <p className="announcement-meta">
                    {levelLabel(group.announcement?.level)} • {group.announcement?.school}
                  </p>
                </div>
                <div className="announcement-meta">
                  <span>Deadline: {formatDate(group.announcement?.deadline)}</span>
                  <span>Vacancies: {group.announcement?.vacancies ?? "--"}</span>
                </div>
              </header>

              <div className="applications-list">
                {group.applications.map((application) => {
                  const summary = ierEntries[application.teacherId];
                  const badgeClass = `status-badge status-${(application.status || "submitted").replace(/_/g, "-")}`;

                  return (
                    <div key={application.id} className="application-card">
                      <div className="application-header">
                        <div>
                          <h3>{application.applicationCode}</h3>
                          <p className="teacher-email">{application.teacher?.email}</p>
                        </div>
                        <div className="status-actions">
                          <span className={badgeClass}>{application.status.replace(/_/g, " ")}</span>
                          <div className="action-buttons">
                            <button type="button" onClick={() => openDecisionModal(application, "under_review")}>Under review</button>
                            <button type="button" onClick={() => openDecisionModal(application, "accepted")} className="accept">Accept</button>
                            <button type="button" onClick={() => openDecisionModal(application, "rejected")} className="reject">Reject</button>
                          </div>
                        </div>
                      </div>

                      <div className="ier-summary-card">
                        <div className="ier-summary-header">
                          <div>
                            <h4>Initial Evaluation Result</h4>
                            {summary ? (
                              <p className="ier-summary-subtitle">
                                Application Code: <strong>{summary.applicationCode}</strong>
                              </p>
                            ) : (
                              <p className="ier-summary-subtitle">No IER record found for this teacher.</p>
                            )}
                          </div>
                          <div className={`ier-status-badge status-${(summary?.remarkStatus || "pending").toLowerCase()}`}>
                            {summary ? summary.remarkStatus?.toUpperCase() : "NOT LISTED"}
                          </div>
                        </div>
                        <div className="ier-summary-grid">
                          <div>
                            <span className="ier-summary-label">Grade Level</span>
                            <span className="ier-summary-value">{summary?.gradeLevel || group.announcement?.level || "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Target Position</span>
                            <span className="ier-summary-value">{summary?.targetPosition || group.announcement?.position?.title || "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Training Hours</span>
                            <span className="ier-summary-value">{summary?.trainingHoursTotal ?? "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Experience Years</span>
                            <span className="ier-summary-value">{summary?.experienceYearsTotal != null ? summary.experienceYearsTotal : "--"}</span>
                          </div>
                          <div>
                            <span className="ier-summary-label">Performance</span>
                            <span className="ier-summary-value">{summary?.performanceStatus || "Not evaluated"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))
        )}
      </section>

      {decisionModal && (
        <div className="decision-modal-backdrop">
          <div className="decision-modal">
            <h3>Update Application Status</h3>
            <p>
              Update status for <strong>{decisionModal.application.applicationCode}</strong> to <strong>{decisionModal.status.replace(/_/g, " ")}</strong>.
            </p>
            <form onSubmit={submitDecision}>
              <label>
                <span>Decision Note (optional)</span>
                <textarea
                  rows={3}
                  value={decisionModal.note}
                  onChange={(event) => setDecisionModal((prev) => ({ ...prev, note: event.target.value }))}
                />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setDecisionModal(null)} disabled={saving}>Cancel</button>
                <button type="submit" className="primary" disabled={saving}>
                  {saving ? "Saving..." : "Confirm"}
                </button>
              </div>
            </form>
=======
          <p>Review teacher submissions and finalize appointments.</p>
        </div>
      </header>

      <div className="applications-filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by school, position, or teacher"
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status}
          onChange={(event) => updateFilter("status", event.target.value)}
        >
          {ANNOUNCEMENT_STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={applicationStatus}
          onChange={(event) => updateApplicationStatusFilter(event.target.value)}
        >
          {APPLICATION_STATUS_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={pageSize}
          onChange={(event) => changePageSize(event.target.value)}
        >
          {PAGE_SIZE_OPTIONS.map((option) => (
            <option key={option} value={option}>{option} per page</option>
          ))}
        </select>
      </div>

      <div className="applications-summary">
        <span>
          {loading
            ? "Loading applications…"
            : paginationMeta.total === 0
              ? "No applications match the selected filters."
              : `Showing ${startIndex}-${endIndex} of ${paginationMeta.total}`}
        </span>
        {paginationMeta.total > 0 && (
          <div className="status-breakdown">
            <span>Submitted: {statusTotals.submitted}</span>
            <span>Accepted: {statusTotals.accepted}</span>
            <span>Rejected: {statusTotals.rejected}</span>
          </div>
        )}
      </div>

      <div className="applications-list">
        {announcementCards.map(({ announcementId, announcement, applications: appList, stats }) => (
          <article
            key={announcement?.id || announcementId}
            className={`announcement-card status-${announcement?.status || "unknown"}`}
          >
            <header className="announcement-card-header">
              <div>
                <h2>{announcement?.title || announcement?.positionLabel || announcement?.positionCode || "Announcement"}</h2>
                {(announcement?.positionLabel || announcement?.positionCode) && (
                  <p className="announcement-subtitle">{announcement?.positionLabel || announcement?.positionCode}</p>
                )}
                <p className="announcement-meta">
                  Level: <strong>{announcement?.gradeLevelCode || "--"}</strong> • School: <strong>{announcement?.school || "--"}</strong>
                </p>
              </div>
              <div className="announcement-stats">
                <span className="stat-pill submitted">Submitted: {stats.submitted}</span>
                <span className="stat-pill accepted">Accepted: {stats.accepted}</span>
                <span className="stat-pill rejected">Rejected: {stats.rejected}</span>
              </div>
            </header>

            <div className="announcement-details">
              <div>
                <span className="detail-label">Deadline</span>
                <span className="detail-value">{formatDate(announcement?.deadline)}</span>
              </div>
              <div>
                <span className="detail-label">Vacancies</span>
                <span className="detail-value">{announcement?.vacancies != null ? announcement.vacancies : "--"}</span>
              </div>
              <div>
                <span className="detail-label">Status</span>
                <span className={`status-chip ${announcement?.status || "unknown"}`}>
                  {(announcement?.status || "unknown").toUpperCase()}
                </span>
              </div>
              <div>
                <span className="detail-label">Posted</span>
                <span className="detail-value">{formatDate(announcement?.createdAt)}</span>
              </div>
              <div>
                <span className="detail-label">Updated</span>
                <span className="detail-value">{formatDate(announcement?.updatedAt)}</span>
              </div>
            </div>

            {announcement?.description && (
              <div className="announcement-description-block">
                <span className="detail-label">Description</span>
                <p className="detail-value description-text">{announcement.description}</p>
              </div>
            )}

            <div className="applications-table">
              <div className="applications-table-head">
                <span>Applicant</span>
                <span>Application Code</span>
                <span>Submitted</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
              {appList.map((application) => (
                <div key={application.id} className="applications-row">
                  <span>
                    {formatApplicantName(application.teacher) || `Teacher #${application.teacherId}`}
                  </span>
                  <span>{application.applicationCode || "--"}</span>
                  <span>{formatDateTime(application.submittedAt)}</span>
                  <span>
                    <span className={`application-status status-${application.status}`}>
                      {application.status.toUpperCase()}
                    </span>
                  </span>
                  <span>
                    <button
                      type="button"
                      className="outline-btn"
                      onClick={() => openApplication(application)}
                    >
                      Review
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {!emptyState && (
        <div className="pagination-bar">
          <button
            type="button"
            className="pagination-btn"
            onClick={() => changePage(page - 1)}
            disabled={page <= 1 || loading}
          >
            Previous
          </button>
          <span className="pagination-info">Page {page} of {paginationMeta.totalPages}</span>
          <button
            type="button"
            className="pagination-btn"
            onClick={() => changePage(page + 1)}
            disabled={page >= paginationMeta.totalPages || loading}
          >
            Next
          </button>
        </div>
      )}

      {modal && (
        <div className="application-modal-backdrop" onClick={closeModal}>
          <div className="application-modal" onClick={(event) => event.stopPropagation()}>
            <header className="modal-header">
              <h2>Application Review</h2>
              <button type="button" className="modal-close" onClick={closeModal}>×</button>
            </header>

            <div className="modal-body">
              {modal.error && <p className="error-text">{modal.error}</p>}
              <section className="modal-section">
                <h3>Application Details</h3>
                <div className="section-grid">
                  <div>
                    <span className="detail-label">Teacher</span>
                    <span className="detail-value">{formatApplicantName(modal.application.teacher) || `Teacher #${modal.application.teacherId}`}</span>
                  </div>
                  <div>
                    <span className="detail-label">Application Code</span>
                    <span className="detail-value">{modal.application.applicationCode || "--"}</span>
                  </div>
                  <div>
                    <span className="detail-label">Submitted</span>
                    <span className="detail-value">{formatDateTime(modal.application.submittedAt)}</span>
                  </div>
                  <div>
                    <span className="detail-label">Processed</span>
                    <span className="detail-value">{formatDateTime(modal.application.processedAt)}</span>
                  </div>
                </div>
              </section>

              <section className="modal-section">
                <h3>Announcement</h3>
                <div className="section-grid">
                  <div>
                    <span className="detail-label">Position</span>
                    <span className="detail-value">{modal.application.announcement?.positionLabel || modal.application.announcement?.positionCode || "--"}</span>
                  </div>
                  <div>
                    <span className="detail-label">Level</span>
                    <span className="detail-value">{modal.application.announcement?.gradeLevelCode || "--"}</span>
                  </div>
                  <div>
                    <span className="detail-label">School</span>
                    <span className="detail-value">{modal.application.announcement?.school || "--"}</span>
                  </div>
                  <div>
                    <span className="detail-label">Deadline</span>
                    <span className="detail-value">{formatDate(modal.application.announcement?.deadline)}</span>
                  </div>
                </div>
              </section>

              {modal.loading && <p className="empty-state">Loading teacher records…</p>}

              {!modal.loading && modal.readiness && (
                <section className="modal-section">
                  <h3>Eligibility Summary</h3>
                  <div className="readiness-grid">
                    {modal.readiness.items.map((item) => (
                      <div key={item.key} className={`readiness-card ${item.ready ? "ready" : "missing"}`}>
                        <span className="summary-label">{item.label}</span>
                        <span className="summary-value">{item.value}</span>
                        {item.extra && <span className="summary-extra">{item.extra}</span>}
                        <span className={`readiness-pill ${item.ready ? "ready" : "missing"}`}>
                          {item.ready ? "Ready" : "Missing"}
                        </span>
                      </div>
                    ))}
                  </div>

                  {modal.readiness.missing.length > 0 && (
                    <div className="pending-requirements">
                      <span>Pending requirements:</span>
                      <ul>
                        {modal.readiness.missing.map((key) => {
                          const match = modal.readiness.items.find((item) => item.key === key);
                          return <li key={key}>{match ? match.label : key}</li>;
                        })}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {!modal.loading && modal.bundle && (
                <section className="modal-section">
                  <h3>Record Selection</h3>
                  <div className="selection-grid">
                    <label>
                      <span>Education</span>
                      <select
                        value={modal.selection.educationId || ""}
                        onChange={(event) => updateSelection("educationId", event.target.value)}
                        disabled={!modal.readiness || modal.readiness.approvedEducation.length === 0 || modal.decisionLoading}
                      >
                        {modal.readiness && modal.readiness.approvedEducation.length === 0 && <option value="">No approved education records</option>}
                        {modal.readiness?.approvedEducation.map((record) => (
                          <option key={record.id} value={String(record.id)}>{formatEducationOption(record)}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Training</span>
                      <select
                        value={modal.selection.trainingId || ""}
                        onChange={(event) => updateSelection("trainingId", event.target.value)}
                        disabled={!modal.readiness || modal.readiness.approvedTraining.length === 0 || modal.decisionLoading}
                      >
                        {modal.readiness && modal.readiness.approvedTraining.length === 0 && <option value="">No approved training records</option>}
                        {modal.readiness?.approvedTraining.map((record) => (
                          <option key={record.id} value={String(record.id)}>{formatTrainingOption(record)}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Experience</span>
                      <select
                        value={modal.selection.experienceId || ""}
                        onChange={(event) => updateSelection("experienceId", event.target.value)}
                        disabled={!modal.readiness || modal.readiness.approvedExperience.length === 0 || modal.decisionLoading}
                      >
                        {modal.readiness && modal.readiness.approvedExperience.length === 0 && <option value="">No approved experience records</option>}
                        {modal.readiness?.approvedExperience.map((record) => (
                          <option key={record.id} value={String(record.id)}>{formatExperienceOption(record)}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Eligibility</span>
                      <select
                        value={modal.selection.eligibilityId || ""}
                        onChange={(event) => updateSelection("eligibilityId", event.target.value)}
                        disabled={!modal.readiness || modal.readiness.approvedEligibility.length === 0 || modal.decisionLoading}
                      >
                        {modal.readiness && modal.readiness.approvedEligibility.length === 0 && <option value="">No approved eligibility records</option>}
                        {modal.readiness?.approvedEligibility.map((record) => (
                          <option key={record.id} value={String(record.id)}>{formatEligibilityOption(record)}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Application Year</span>
                      <input
                        type="number"
                        min="2000"
                        value={modal.selection.applicationYear || ""}
                        onChange={(event) => updateSelection("applicationYear", event.target.value)}
                        disabled={modal.decisionLoading}
                      />
                    </label>
                  </div>
                </section>
              )}
            </div>

            <footer className="modal-footer">
              <button type="button" className="outline-btn" onClick={closeModal} disabled={modal?.decisionLoading}>Close</button>
              <div className="modal-actions">
                <button
                  type="button"
                  className="outline-btn danger"
                  onClick={() => handleDecision("rejected")}
                  disabled={modal?.decisionLoading || modal?.application.status !== "submitted"}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => handleDecision("accepted")}
                  disabled={
                    modal?.decisionLoading ||
                    modal?.application.status !== "submitted" ||
                    !modal?.readiness ||
                    modal.readiness.missing.length > 0
                  }
                >
                  {modal?.decisionLoading ? "Saving…" : "Accept"}
                </button>
              </div>
            </footer>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
          </div>
        </div>
      )}
    </div>
  );
}
