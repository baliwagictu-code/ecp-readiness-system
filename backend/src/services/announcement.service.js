const { Op, fn, col, literal } = require("sequelize");
const path = require("path");
const fs = require("fs");
const {
  TeacherAnnouncement,
  AnnouncementApplication,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  TeacherIER,
  User,
  sequelize
} = require("../models");
const { resolveGradeLevel, attachGradeLevelMeta } = require("../constants/gradeLevels");
const { resolvePosition, attachPositionMeta } = require("../constants/positionTitles");
const documentActionLogService = require("./documentactionlogs.service");
const { createIerEntry } = require("./ier.service");

const ANNOUNCEMENT_STATUSES = ["open", "closed", "archived"];
const APPLICATION_STATUSES = ["submitted", "accepted", "rejected"];

function sanitizeFilename(filename) {
  if (!filename) return null;
  const timestamp = Date.now();
  const safeName = filename.replace(/[^a-zA-Z0-9_.-]/g, "_");
  return `${timestamp}_${safeName}`;
}

async function ensureDeadlineState(announcement) {
  if (!announcement) return announcement;
  if (announcement.status !== "open") {
    return announcement;
  }

  if (announcement.deadline && new Date(announcement.deadline) < new Date()) {
    announcement.status = "closed";
    announcement.closedAt = announcement.closedAt || new Date();
    await announcement.save();
  }

  return announcement;
}

async function ensureAttachmentDirectory() {
  const uploadsDir = path.join(__dirname, "../../uploads/announcements");
  await fs.promises.mkdir(uploadsDir, { recursive: true });
  return uploadsDir;
}

function serializeAnnouncement(record) {
  if (!record) return null;
  const plain = typeof record.toJSON === "function" ? record.toJSON() : record;
  const withGrade = attachGradeLevelMeta(plain, { labelKey: "gradeLevel", codeKey: "gradeLevelCode" });
  return attachPositionMeta(withGrade, { labelKey: "positionLabel", codeKey: "positionCode" });
}

function serializeApplication(record) {
  if (!record) return null;
  const plain = typeof record.toJSON === "function" ? record.toJSON() : record;
  if (plain.announcement) {
    plain.announcement = serializeAnnouncement(plain.announcement);
  }
  if (plain.teacher) {
    const t = plain.teacher;
    const parts = [t.firstName, t.middleName, t.lastName].filter(Boolean);
    plain.teacher.fullName = parts.length ? parts.join(" ") : null;
  }
  return plain;
}

async function getApplicationMetrics(announcementId) {
  const count = await AnnouncementApplication.count({ where: { announcementId } });
  return {
    applicationCount: count,
    hasApplications: count > 0
  };
}

async function getNextSequence({ gradeLevelCode, positionCode, applicationYear }) {
  const latest = await AnnouncementApplication.findOne({
    where: { applicationYear },
    include: [
      {
        model: TeacherAnnouncement,
        as: "announcement",
        attributes: [],
        where: {
          gradeLevelCode,
          positionCode
        }
      }
    ],
    order: [["sequenceNumber", "DESC"]]
  });

  if (!latest) {
    return 1;
  }

  return latest.sequenceNumber + 1;
}

function buildApplicationCode({ gradeLevelCode, positionCode, applicationYear, sequenceNumber }) {
  const gradeSegment = (gradeLevelCode || "UNK").toUpperCase();
  const positionSegment = (positionCode || "UNK").toUpperCase();
  const paddedSequence = String(sequenceNumber).padStart(4, "0");
  return `${gradeSegment}-${positionSegment}-${applicationYear}-${paddedSequence}`;
}

async function checkTeacherReadiness(teacherId) {
  const [educationCount, trainingCount, experienceCount, eligibilityCount] = await Promise.all([
    TeacherEducation.count({ where: { teacherId, status: "Approved" } }),
    TeacherTraining.count({ where: { teacherId, status: "Approved" } }),
    TeacherExperience.count({ where: { teacherId, status: "Approved" } }),
    TeacherEligibility.count({ where: { teacherId, status: "Approved" } })
  ]);

  const missing = [];
  if (!educationCount) missing.push("education");
  if (!trainingCount) missing.push("training");
  if (!experienceCount) missing.push("experience");
  if (!eligibilityCount) missing.push("eligibility");

  return {
    ready: missing.length === 0,
    missing
  };
}

async function createAnnouncement({
  payload,
  creatorId,
  attachment
}) {
  const {
    title,
    positionCode,
    gradeLevelCode,
    school,
    deadline,
    vacancies,
    description
  } = payload;

  const normalizedTitle = title ? title.trim() : "";
  if (!normalizedTitle) {
    const error = new Error("Title is required");
    error.status = 400;
    throw error;
  }

  const positionMeta = resolvePosition({ code: positionCode, label: positionCode });
  if (!positionMeta) {
    const error = new Error("Invalid position code");
    error.status = 400;
    throw error;
  }

  const gradeMeta = resolveGradeLevel({ code: gradeLevelCode, label: gradeLevelCode });
  if (!gradeMeta) {
    const error = new Error("Invalid grade level code");
    error.status = 400;
    throw error;
  }

  const deadlineDate = deadline ? new Date(deadline) : null;
  if (!deadlineDate || Number.isNaN(deadlineDate.getTime())) {
    const error = new Error("Deadline must be a valid date");
    error.status = 400;
    throw error;
  }

  const uploadsDir = attachment ? await ensureAttachmentDirectory() : null;
  let attachmentPath = null;

  if (attachment) {
    const filename = sanitizeFilename(attachment.originalname);
    attachmentPath = path.join("announcements", filename).replace(/\\/g, "/");
    await fs.promises.writeFile(path.join(uploadsDir, filename), attachment.buffer);
  }

  const announcement = await TeacherAnnouncement.create({
    title: normalizedTitle,
    positionCode: positionMeta.code,
    gradeLevelCode: gradeMeta.code,
    school: school ? school.trim() : null,
    deadline: deadlineDate,
    vacancies: vacancies != null ? Number(vacancies) : null,
    description: description ? description.trim() : null,
    attachmentPath,
    status: "open",
    createdBy: creatorId || null
  });

  const serialized = serializeAnnouncement(announcement);
  serialized.applicationCount = 0;
  serialized.hasApplications = false;
  return serialized;
}

async function updateAnnouncement(id, { payload, attachment, remover }) {
  const announcement = await TeacherAnnouncement.findByPk(id, {
    include: [{ model: AnnouncementApplication, as: "applications", attributes: ["id"], limit: 1 }]
  });

  if (!announcement) {
    const error = new Error("Announcement not found");
    error.status = 404;
    throw error;
  }

  await ensureDeadlineState(announcement);

  if (announcement.status !== "open") {
    const error = new Error("Cannot update an announcement that is not open");
    error.status = 400;
    throw error;
  }

  const hasApplications = announcement.applications && announcement.applications.length > 0;

  const { title, school, deadline, vacancies, description, positionCode, gradeLevelCode, status } = payload || {};

  if (title !== undefined) {
    const normalizedTitle = title ? title.trim() : "";
    if (!normalizedTitle) {
      const error = new Error("Title is required");
      error.status = 400;
      throw error;
    }
    announcement.title = normalizedTitle;
  }

  if (status && !ANNOUNCEMENT_STATUSES.includes(status)) {
    const error = new Error("Invalid announcement status");
    error.status = 400;
    throw error;
  }

  if (!hasApplications) {
    if (positionCode) {
      const positionMeta = resolvePosition({ code: positionCode, label: positionCode });
      if (!positionMeta) {
        const error = new Error("Invalid position code");
        error.status = 400;
        throw error;
      }
      announcement.positionCode = positionMeta.code;
    }

    if (gradeLevelCode) {
      const gradeMeta = resolveGradeLevel({ code: gradeLevelCode, label: gradeLevelCode });
      if (!gradeMeta) {
        const error = new Error("Invalid grade level code");
        error.status = 400;
        throw error;
      }
      announcement.gradeLevelCode = gradeMeta.code;
    }
  }

  if (school !== undefined) {
    announcement.school = school ? school.trim() : null;
  }

  if (deadline !== undefined) {
    if (!deadline) {
      const error = new Error("Deadline is required");
      error.status = 400;
      throw error;
    }
    const deadlineDate = new Date(deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      const error = new Error("Deadline must be a valid date");
      error.status = 400;
      throw error;
    }
    announcement.deadline = deadlineDate;
  }

  if (vacancies !== undefined) {
    announcement.vacancies = vacancies != null ? Number(vacancies) : null;
  }

  if (description !== undefined) {
    announcement.description = description ? description.trim() : null;
  }

  if (status && status !== announcement.status) {
    if (status === "closed") {
      announcement.closedAt = new Date();
    }
    if (status === "archived") {
      announcement.archivedAt = new Date();
    }
    announcement.status = status;
  }

  if (attachment) {
    const uploadsDir = await ensureAttachmentDirectory();
    const filename = sanitizeFilename(attachment.originalname);
    if (announcement.attachmentPath) {
      try {
        await fs.promises.unlink(path.join(__dirname, "../../uploads", announcement.attachmentPath));
      } catch (err) {
        // ignore missing file
      }
    }
    announcement.attachmentPath = path.join("announcements", filename).replace(/\\/g, "/");
    await fs.promises.writeFile(path.join(uploadsDir, filename), attachment.buffer);
  } else if (remover) {
    if (announcement.attachmentPath) {
      try {
        await fs.promises.unlink(path.join(__dirname, "../../uploads", announcement.attachmentPath));
      } catch (err) {
        // ignore
      }
    }
    announcement.attachmentPath = null;
  }

  await announcement.save();
  const serialized = serializeAnnouncement(announcement);
  const metrics = await getApplicationMetrics(announcement.id);
  return { ...serialized, ...metrics };
}

async function archiveAnnouncement(id) {
  const announcement = await TeacherAnnouncement.findByPk(id);
  if (!announcement) {
    const error = new Error("Announcement not found");
    error.status = 404;
    throw error;
  }

  announcement.status = "archived";
  announcement.archivedAt = new Date();
  await announcement.save();
  const serialized = serializeAnnouncement(announcement);
  const metrics = await getApplicationMetrics(announcement.id);
  return { ...serialized, ...metrics };
}

async function listAnnouncements({ filters = {}, teacherId = null, includeClosed = true }) {
  const where = {};

  if (filters.status) {
    if (filters.status === "active") {
      where.status = { [Op.in]: ["open"] };
    } else if (ANNOUNCEMENT_STATUSES.includes(filters.status)) {
      where.status = filters.status;
    }
  }

  if (filters.search) {
    const query = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { title: { [Op.iLike]: query } },
      { school: { [Op.iLike]: query } },
      { description: { [Op.iLike]: query } }
    ];
  }

  const announcements = await TeacherAnnouncement.findAll({
    where,
    order: [["status", "ASC"], ["deadline", "ASC"]]
  });

  const serialized = await Promise.all(
    announcements.map(async (announcement) => {
      await ensureDeadlineState(announcement);
      const data = serializeAnnouncement(announcement);
      const metrics = await getApplicationMetrics(announcement.id);
      Object.assign(data, metrics);
      if (teacherId) {
        const existingApplication = await AnnouncementApplication.findOne({
          where: {
            announcementId: announcement.id,
            teacherId
          }
        });
        data.viewerApplication = existingApplication ? serializeApplication(existingApplication) : null;
      }
      return data;
    })
  );

  if (!includeClosed) {
    return serialized.filter((item) => item.status === "open");
  }

  const sorted = serialized.sort((a, b) => {
    if (a.status === b.status) {
      const deadlineDiff = new Date(a.deadline) - new Date(b.deadline);
      if (deadlineDiff !== 0) return deadlineDiff;
      return b.id - a.id;
    }
    const order = { open: 0, closed: 1, archived: 2 };
    return order[a.status] - order[b.status];
  });

  return sorted;
}

async function listApplications({
  announcementId,
  status,
  announcementStatus,
  search,
  page,
  pageSize
}) {
  const where = {};
  const announcementWhere = {};

  if (announcementId) {
    where.announcementId = announcementId;
  }

  if (status && status !== "all") {
    where.status = status;
  }

  if (announcementStatus && announcementStatus !== "all") {
    announcementWhere.status = announcementStatus;
  }

  const sanitizedPageSize = Math.max(1, Math.min(Number(pageSize) || 20, 100));
  const sanitizedPage = Math.max(Number(page) || 1, 1);
  const offset = (sanitizedPage - 1) * sanitizedPageSize;

  if (search && search.trim()) {
    const query = `%${search.trim()}%`;
    where[Op.or] = [
      { applicationCode: { [Op.iLike]: query } },
      { "$teacher.email$": { [Op.iLike]: query } },
      { "$announcement.title$": { [Op.iLike]: query } },
      { "$announcement.school$": { [Op.iLike]: query } },
      { "$announcement.positionCode$": { [Op.iLike]: query } }
    ];
  }

  const announcementInclude = {
    model: TeacherAnnouncement,
    as: "announcement",
    required: true,
    attributes: [
      "id",
      "title",
      "positionCode",
      "gradeLevelCode",
      "school",
      "deadline",
      "vacancies",
      "status",
      "description",
      "attachmentPath",
      "createdAt",
      "updatedAt"
    ]
  };

  if (Object.keys(announcementWhere).length > 0) {
    announcementInclude.where = announcementWhere;
  }

  const include = [
    announcementInclude,
    {
      model: User,
      as: "teacher",
      attributes: ["id", "email", "roleId", "firstName", "middleName", "lastName"],
      required: false
    }
  ];

  const queryResult = await AnnouncementApplication.findAndCountAll({
    where,
    include,
    order: [["submittedAt", "ASC"]],
    limit: sanitizedPageSize,
    offset,
    distinct: true
  });

  let rows = queryResult.rows;
  const count = queryResult.count;

  const statsInclude = [
    {
      model: TeacherAnnouncement,
      as: "announcement",
      attributes: [],
      required: true
    },
    {
      model: User,
      as: "teacher",
      attributes: [],
      required: false
    }
  ];

  if (Object.keys(announcementWhere).length > 0) {
    statsInclude[0].where = announcementWhere;
  }

  const statsRaw = await AnnouncementApplication.findAll({
    attributes: [
      [col("AnnouncementApplication.announcement_id"), "announcementId"],
      [col("AnnouncementApplication.status"), "status"],
      [fn("COUNT", literal("*")), "count"]
    ],
    where,
    include: statsInclude,
    group: ["AnnouncementApplication.announcement_id", "AnnouncementApplication.status"],
    raw: true
  });

  const announcementStats = {};
  const statusTotals = { submitted: 0, accepted: 0, rejected: 0, total: 0 };

  statsRaw.forEach((entry) => {
    const id = entry.announcementId;
    const countValue = Number(entry.count) || 0;
    if (!announcementStats[id]) {
      announcementStats[id] = { total: 0, submitted: 0, accepted: 0, rejected: 0 };
    }
    announcementStats[id].total += countValue;
    statusTotals.total += countValue;
    if (entry.status === "submitted") {
      announcementStats[id].submitted += countValue;
    } else if (entry.status === "accepted") {
      announcementStats[id].accepted += countValue;
      statusTotals.accepted += countValue;
    } else if (entry.status === "rejected") {
      announcementStats[id].rejected += countValue;
      statusTotals.rejected += countValue;
    }
  });

  // Treat all applications as part of the "submitted" counter regardless of final status
  Object.keys(announcementStats).forEach((id) => {
    const stats = announcementStats[id];
    stats.submitted = stats.total;
  });
  statusTotals.submitted = statusTotals.total;

  const totalPages = Math.max(1, Math.ceil(count / sanitizedPageSize));
  const effectivePage = count === 0 ? 1 : Math.min(sanitizedPage, totalPages);

  if (effectivePage !== sanitizedPage && count > 0) {
    const adjustedOffset = (effectivePage - 1) * sanitizedPageSize;
    rows = await AnnouncementApplication.findAll({
      where,
      include,
      order: [["submittedAt", "ASC"]],
      limit: sanitizedPageSize,
      offset: adjustedOffset
    });
  }

  return {
    data: rows.map(serializeApplication),
    meta: {
      total: count,
      page: effectivePage,
      pageSize: sanitizedPageSize,
      totalPages,
      statusTotals,
      announcementStats
    }
  };
}

async function applyToAnnouncement({ announcementId, teacherId }) {
  const announcement = await TeacherAnnouncement.findByPk(announcementId);
  if (!announcement) {
    const error = new Error("Announcement not found");
    error.status = 404;
    throw error;
  }

  await ensureDeadlineState(announcement);

  if (announcement.status !== "open") {
    const error = new Error("This announcement is no longer accepting applications");
    error.status = 400;
    throw error;
  }

  if (announcement.deadline && new Date(announcement.deadline) < new Date()) {
    const error = new Error("The deadline for this announcement has passed");
    error.status = 400;
    throw error;
  }

  const existing = await AnnouncementApplication.findOne({ where: { announcementId, teacherId } });
  if (existing) {
    const error = new Error("You have already applied to this announcement");
    error.status = 400;
    throw error;
  }

  const readiness = await checkTeacherReadiness(teacherId);
  if (!readiness.ready) {
    const error = new Error(`Missing approved records for: ${readiness.missing.join(", ")}`);
    error.status = 400;
    throw error;
  }

  const gradeMeta = resolveGradeLevel({ code: announcement.gradeLevelCode, label: announcement.gradeLevelCode });
  const positionMeta = resolvePosition({ code: announcement.positionCode, label: announcement.positionCode });

  const applicationYear = announcement.deadline
    ? new Date(announcement.deadline).getFullYear()
    : new Date().getFullYear();

  const sequenceNumber = await getNextSequence({
    gradeLevelCode: gradeMeta?.code || announcement.gradeLevelCode,
    positionCode: positionMeta?.code || announcement.positionCode,
    applicationYear
  });

  const applicationCode = buildApplicationCode({
    gradeLevelCode: gradeMeta?.code || announcement.gradeLevelCode,
    positionCode: positionMeta?.code || announcement.positionCode,
    applicationYear,
    sequenceNumber
  });

  const application = await AnnouncementApplication.create({
    announcementId,
    teacherId,
    applicationCode,
    sequenceNumber,
    applicationYear,
    status: "submitted",
    lockedAt: new Date(),
    submittedAt: new Date()
  });

  return serializeApplication(application);
}

async function markApplication({ applicationId, status, actorId, actorRole, selection }) {
  if (!APPLICATION_STATUSES.includes(status)) {
    const error = new Error("Invalid application status");
    error.status = 400;
    throw error;
  }

  const application = await AnnouncementApplication.findByPk(applicationId, {
    include: [{ model: TeacherAnnouncement, as: "announcement" }]
  });

  if (!application) {
    const error = new Error("Application not found");
    error.status = 404;
    throw error;
  }

  if (application.status !== "submitted") {
    const error = new Error("This application has already been processed");
    error.status = 400;
    throw error;
  }

  if (!application.announcement) {
    const error = new Error("Announcement not found for this application");
    error.status = 404;
    throw error;
  }

  const transaction = await sequelize.transaction();
  let createdIer = false;

  try {
    application.status = status;
    application.lockedAt = application.lockedAt || new Date();
    application.processedAt = new Date();
    await application.save({ transaction });

    if (status === "accepted") {
      if (!selection) {
        const err = new Error("IER selection is required to accept an application");
        err.status = 400;
        throw err;
      }

      const gradeMeta = resolveGradeLevel({ code: application.announcement.gradeLevelCode, label: application.announcement.gradeLevelCode });
      const positionMeta = resolvePosition({ code: application.announcement.positionCode, label: application.announcement.positionCode });

      const ierPayload = {
        gradeLevel: gradeMeta?.label || application.announcement.gradeLevelCode,
        gradeLevelCode: gradeMeta?.code || application.announcement.gradeLevelCode,
        targetPosition: positionMeta?.label || application.announcement.positionCode,
        targetPositionCode: positionMeta?.code || application.announcement.positionCode,
        applicationYear: Number(selection.applicationYear) || (application.announcement.deadline
          ? new Date(application.announcement.deadline).getFullYear()
          : new Date().getFullYear()),
        educationId: selection.educationId,
        trainingId: selection.trainingId,
        experienceId: selection.experienceId,
        eligibilityId: selection.eligibilityId
      };

      if (!ierPayload.educationId || !ierPayload.trainingId || !ierPayload.experienceId || !ierPayload.eligibilityId) {
        const err = new Error("Complete education, training, experience, and eligibility selections before accepting");
        err.status = 400;
        throw err;
      }

      const createIerPayload = {
        teacherId: application.teacherId,
        gradeLevel: ierPayload.gradeLevel,
        gradeLevelCode: ierPayload.gradeLevelCode,
        targetPosition: ierPayload.targetPosition,
        targetPositionCode: ierPayload.targetPositionCode,
        applicationYear: ierPayload.applicationYear,
        educationId: ierPayload.educationId,
        trainingId: ierPayload.trainingId,
        experienceId: ierPayload.experienceId,
        eligibilityId: ierPayload.eligibilityId
      };

      await createIerEntry(createIerPayload, { id: actorId, role: actorRole }, { transaction, skipLog: true });
      createdIer = true;
    }

    await transaction.commit();

    try {
      await documentActionLogService.createLog({
        teacherId: application.teacherId,
        actorId,
        actorRole,
        section: "applications",
        action: status === "accepted" ? "application_accepted" : "application_rejected",
        details: `Application ${application.applicationCode || application.id} marked as ${status}`
      });
    } catch (logError) {
      console.error("Application mark log error:", logError);
    }

    if (createdIer) {
      try {
        await documentActionLogService.createLog({
          teacherId: application.teacherId,
          actorId,
          actorRole,
          section: "ier",
          action: "created",
          details: `IER entry generated from application ${application.applicationCode || application.id}`
        });
      } catch (logError) {
        console.error("IER log error:", logError);
      }
    }

    return serializeApplication(application);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

module.exports = {
  ANNOUNCEMENT_STATUSES,
  APPLICATION_STATUSES,
  createAnnouncement,
  updateAnnouncement,
  archiveAnnouncement,
  listAnnouncements,
  listApplications,
  applyToAnnouncement,
  markApplication,
  checkTeacherReadiness,
  ensureDeadlineState
};
