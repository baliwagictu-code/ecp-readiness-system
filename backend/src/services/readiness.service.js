const { Op } = require("sequelize");
const db = require("../db");
const {
  sequelize,
  Achievement,
  DocumentType,
  TeacherDocument,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  TeacherIER
} = require("../models");

const ACHIEVEMENTS_REQUIRED = 20;
const IPCRF_REQUIRED_RATING = 4.0;
const APPROVED_STATUSES = ["Approved", "approved"];

function toLowerStatus(value) {
  if (!value) return "";
  return String(value).trim().toLowerCase();
}

async function fetchAchievementBreakdown(teacherId) {
  const rows = await Achievement.findAll({
    where: { teacherId },
    attributes: [
      "status",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"]
    ],
    group: ["status"],
    raw: true
  });

  return rows.reduce(
    (acc, row) => {
      const status = toLowerStatus(row.status);
      acc[status] = Number(row.count) || 0;
      return acc;
    },
    {}
  );
}

async function fetchLatestIpcrfRecord(teacherId) {
  try {
    const result = await db.query(
      `SELECT id, year, rating, status, admin_notes FROM ipcrf WHERE teacher_id = $1 ORDER BY year DESC LIMIT 1`,
      [teacherId]
    );
    return result.rows[0] || null;
  } catch (error) {
    if (error?.code === "42P01") {
      return null;
    }
    throw error;
  }
}

function mapDocument(record, labelFallback) {
  if (!record) return null;
  const status = toLowerStatus(record.status) || "pending";
  return {
    id: record.id,
    docType: record.docType,
    label: labelFallback,
    status,
    statusLabel: record.status ? String(record.status).toUpperCase() : "PENDING",
    feedback: record.adminFeedback || null
  };
}

function buildCredentialSummary({ educationCount, trainingCount, experienceCount, eligibilityCount }) {
  const categories = [
    { key: "education", label: "Education Record", count: educationCount },
    { key: "training", label: "Training Record", count: trainingCount },
    { key: "experience", label: "Experience Record", count: experienceCount },
    { key: "eligibility", label: "Eligibility Record", count: eligibilityCount }
  ];

  const totalCategories = categories.length;
  const metCategories = categories.filter((item) => item.count > 0).length;

  return {
    totalCategories,
    metCategories,
    meetsRequirement: metCategories === totalCategories,
    categories: categories.map((item) => ({
      ...item,
      met: item.count > 0
    }))
  };
}

function computeReadinessScore({ achievementsRatio, documentsRatio, credentialsRatio, ipcrfRatio }) {
  const ratios = [achievementsRatio, documentsRatio, credentialsRatio, ipcrfRatio].filter(
    (value) => typeof value === "number"
  );

  if (!ratios.length) {
    return 0;
  }

  const average = ratios.reduce((sum, value) => sum + value, 0) / ratios.length;
  return Math.round(Math.max(0, Math.min(average, 1)) * 100);
}

exports.computeTeacherReadiness = async (teacherId) => {
  const [achievementCounts, documentTypes, teacherDocs, educationCount, trainingCount, experienceCount, eligibilityCount, latestIpcrf, ierEntry] = await Promise.all([
    fetchAchievementBreakdown(teacherId),
    DocumentType.findAll({ raw: true }),
    TeacherDocument.findAll({ where: { teacherId }, raw: true }),
    TeacherEducation.count({ where: { teacherId, status: { [Op.in]: APPROVED_STATUSES } } }),
    TeacherTraining.count({ where: { teacherId, status: { [Op.in]: APPROVED_STATUSES } } }),
    TeacherExperience.count({ where: { teacherId, status: { [Op.in]: APPROVED_STATUSES } } }),
    TeacherEligibility.count({ where: { teacherId, status: { [Op.in]: APPROVED_STATUSES } } }),
    fetchLatestIpcrfRecord(teacherId),
    TeacherIER.findOne({ where: { teacherId }, raw: true })
  ]);

  const approvedAchievements = achievementCounts.approved || achievementCounts["approved"] || 0;
  const pendingAchievements = achievementCounts.pending || achievementCounts["pending"] || 0;
  const returnedAchievements = achievementCounts.returned || achievementCounts["returned"] || 0;
  const rejectedAchievements = achievementCounts.rejected || achievementCounts["rejected"] || 0;

  const achievementsRatio = ACHIEVEMENTS_REQUIRED
    ? Math.min(approvedAchievements / ACHIEVEMENTS_REQUIRED, 1)
    : 1;

  const requiredDocTypes = documentTypes.filter((type) => Boolean(type.required));
  const docTypeLabelMap = documentTypes.reduce((acc, type) => {
    acc[type.docType] = type.label || type.docType;
    return acc;
  }, {});

  const docByType = teacherDocs.reduce((acc, doc) => {
    acc[doc.docType] = doc;
    return acc;
  }, {});

  const missingDocuments = requiredDocTypes
    .filter((type) => !docByType[type.docType])
    .map((type) => ({
      docType: type.docType,
      label: type.label || type.docType
    }));

  const pendingDocuments = teacherDocs
    .map((doc) => mapDocument(doc, docTypeLabelMap[doc.docType] || doc.docType))
    .filter((item) => {
      if (!item) return false;
      return !["approved", "rejected", "returned"].includes(item.status);
    });

  const needsAttentionDocuments = teacherDocs
    .map((doc) => mapDocument(doc, docTypeLabelMap[doc.docType] || doc.docType))
    .filter((item) => item && ["rejected", "returned"].includes(item.status));

  const approvedDocuments = requiredDocTypes.reduce((count, type) => {
    const doc = docByType[type.docType];
    const status = toLowerStatus(doc?.status);
    if (status === "approved") {
      return count + 1;
    }
    return count;
  }, 0);

  const documentsRatio = requiredDocTypes.length
    ? Math.min(approvedDocuments / requiredDocTypes.length, 1)
    : 1;

  const credentialSummary = buildCredentialSummary({
    educationCount,
    trainingCount,
    experienceCount,
    eligibilityCount
  });

  const credentialsRatio = credentialSummary.totalCategories
    ? credentialSummary.metCategories / credentialSummary.totalCategories
    : 1;

  let ipcrfRatio = 0;
  let readinessIpcrf = {
    rating: null,
    year: null,
    status: null,
    meetsRequirement: false,
    requiredRating: IPCRF_REQUIRED_RATING
  };

  if (latestIpcrf) {
    const rating = Number(latestIpcrf.rating);
    const status = toLowerStatus(latestIpcrf.status);
    const normalizedRating = Number.isFinite(rating) ? rating : null;
    const meetsRequirement = Boolean(normalizedRating) && normalizedRating >= IPCRF_REQUIRED_RATING && status === "approved";
    ipcrfRatio = normalizedRating
      ? Math.min(normalizedRating / IPCRF_REQUIRED_RATING, 1)
      : 0;
    readinessIpcrf = {
      rating: normalizedRating,
      year: latestIpcrf.year || null,
      status: latestIpcrf.status || null,
      meetsRequirement,
      requiredRating: IPCRF_REQUIRED_RATING
    };
  }

  const readinessScore = computeReadinessScore({
    achievementsRatio,
    documentsRatio,
    credentialsRatio,
    ipcrfRatio
  });

  return {
    teacherId,
    readinessScore,
    targetPosition: ierEntry?.targetPosition || null,
    metrics: {
      achievements: {
        approved: approvedAchievements,
        pending: pendingAchievements,
        returned: returnedAchievements,
        rejected: rejectedAchievements,
        required: ACHIEVEMENTS_REQUIRED,
        meetsRequirement: approvedAchievements >= ACHIEVEMENTS_REQUIRED
      },
      documents: {
        approved: approvedDocuments,
        required: requiredDocTypes.length,
        pending: pendingDocuments.length,
        needsAttention: needsAttentionDocuments.length,
        missing: missingDocuments.length,
        meetsRequirement: requiredDocTypes.length ? approvedDocuments >= requiredDocTypes.length : true
      },
      credentials: credentialSummary,
      ipcrf: readinessIpcrf
    },
    requirements: [
      {
        key: "achievements",
        label: "Achievements Completed",
        value: approvedAchievements,
        required: ACHIEVEMENTS_REQUIRED,
        meetsRequirement: approvedAchievements >= ACHIEVEMENTS_REQUIRED
      },
      {
        key: "documents",
        label: "Approved Documents",
        value: approvedDocuments,
        required: requiredDocTypes.length,
        meetsRequirement: requiredDocTypes.length ? approvedDocuments >= requiredDocTypes.length : true
      },
      {
        key: "credentials",
        label: "Core Credentials Cleared",
        value: credentialSummary.metCategories,
        required: credentialSummary.totalCategories,
        meetsRequirement: credentialSummary.meetsRequirement
      },
      {
        key: "ipcrf",
        label: "IPCRF Rating",
        value: readinessIpcrf.rating,
        required: IPCRF_REQUIRED_RATING,
        meetsRequirement: readinessIpcrf.meetsRequirement
      }
    ],
    missingDocuments,
    pendingDocuments,
    needsAttentionDocuments
  };
};
