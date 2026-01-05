const { Op } = require("sequelize");
const {
  sequelize,
  Announcement,
  AnnouncementApplication,
  Position,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  TeacherDocument,
  User
} = require("../models");
const documentActionLogService = require("./documentactionlogs.service");
const { refreshExpiredAnnouncements } = require("./announcements.service");

function requireRoles(req, res, ...roles) {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403).json({ message: "Forbidden" });
    return false;
  }
  return true;
}

async function ensureTeacherReadiness(teacherId) {
  const [educationCount, trainingCount, experienceCount, eligibilityCount, approvedDocuments] = await Promise.all([
    TeacherEducation.count({ where: { teacherId, status: "Approved" } }),
    TeacherTraining.count({ where: { teacherId, status: "Approved" } }),
    TeacherExperience.count({ where: { teacherId, status: "Approved" } }),
    TeacherEligibility.count({ where: { teacherId, status: "Approved" } }),
    countApprovedTeacherDocuments(teacherId)
  ]);

  console.log("[readiness] teacher counts", {
    teacherId,
    educationCount,
    trainingCount,
    experienceCount,
    eligibilityCount,
    approvedDocuments
  });

  if (!educationCount || !trainingCount || !experienceCount || !eligibilityCount) {
    const error = new Error("Please complete your approved education, training, experience, and eligibility records before applying.");
    error.status = 400;
    throw error;
  }

  if (!approvedDocuments) {
    const error = new Error("Please upload and secure approval for required documents before applying.");
    error.status = 400;
    throw error;
  }
}

async function countApprovedTeacherDocuments(teacherId) {
  try {
    return await TeacherDocument.count({ where: { teacherId, status: { [Op.in]: ["approved", "Approved"] } } });
  } catch (error) {
    if (error?.original?.code === "42P01") {
      console.warn("teacher documents table missing; treating as zero count");
      return 0;
    }
    throw error;
  }
}

function sanitizeSegment(value, fallback) {
  if (!value || typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return fallback;
  }

  return trimmed
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "");
}

async function getNextSequence({ level, positionCode, year, transaction }) {
  const prefix = `${level}-${positionCode}-${year}-`;

  const lastApplication = await AnnouncementApplication.findOne({
    where: {
      applicationCode: {
        [Op.like]: `${prefix}%`
      }
    },
    order: [["applicationCode", "DESC"]],
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined
  });

  if (!lastApplication) {
    return 1;
  }

  const code = lastApplication.applicationCode || "";
  const lastSegment = code.split("-").pop();
  const parsed = Number(lastSegment);

  if (Number.isNaN(parsed)) {
    return 1;
  }

  return parsed + 1;
}

async function generateApplicationCode({ level, positionCode, transaction }) {
  const year = new Date().getFullYear();
  const levelSegment = sanitizeSegment(level, "GEN");
  const positionSegment = sanitizeSegment(positionCode, "POS");
  const sequence = await getNextSequence({ level: levelSegment, positionCode: positionSegment, year, transaction });
  const sequenceSegment = String(sequence).padStart(4, "0");
  return `${levelSegment}-${positionSegment}-${year}-${sequenceSegment}`;
}

function serializeApplication(application) {
  const plain = typeof application.get === "function" ? application.get({ plain: true }) : application;
  return plain;
}

exports.applyToAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  const transaction = await sequelize.transaction();

  try {
    const teacherId = req.user.id;
    const { id } = req.params;

    await refreshExpiredAnnouncements(transaction);

    const announcement = await Announcement.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!announcement) {
      await transaction.rollback();
      return res.status(404).json({ message: "Announcement not found" });
    }

    if (announcement.status !== "open") {
      await transaction.rollback();
      return res.status(400).json({ message: "Applications are closed for this announcement" });
    }

    if (announcement.deadline && announcement.deadline < new Date()) {
      await announcement.update({ status: "closed", closedAt: new Date() }, { transaction });
      await transaction.commit();
      return res.status(400).json({ message: "The deadline for this announcement has passed" });
    }

    const existingApplication = await AnnouncementApplication.findOne({
      where: { announcementId: announcement.id, teacherId },
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (existingApplication) {
      await transaction.rollback();
      return res.status(409).json({ message: "You have already applied for this announcement" });
    }

    await ensureTeacherReadiness(teacherId);

    const position = announcement.positionId
      ? await Position.findByPk(announcement.positionId, { transaction })
      : null;
    const positionCode = position?.code || "POS";
    const applicationCode = await generateApplicationCode({
      level: announcement.level,
      positionCode,
      transaction
    });

    const application = await AnnouncementApplication.create(
      {
        announcementId: announcement.id,
        teacherId,
        applicationCode,
        status: "submitted"
      },
      { transaction }
    );

    if (!announcement.lockedAt) {
      await announcement.update({ lockedAt: new Date() }, { transaction });
    }

    await transaction.commit();

    try {
      await documentActionLogService.createLog({
        teacherId,
        actorId: teacherId,
        actorRole: "teacher",
        section: "announcements",
        action: "applied",
        details: `Applied to announcement ${announcement.id} with code ${applicationCode}`
      });
    } catch (logError) {
      console.error("announcement apply log error:", logError);
    }

    res.status(201).json({
      message: "Your application has been submitted.",
      applicationCode,
      application: serializeApplication(application)
    });
  } catch (error) {
    await transaction.rollback();
    console.error("apply announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to submit application" });
  }
};

exports.listTeacherApplications = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const applications = await AnnouncementApplication.findAll({
      where: { teacherId: req.user.id },
      include: [
        {
          model: Announcement,
          as: "announcement",
          include: [{ model: Position, as: "position" }]
        }
      ],
      order: [["submittedAt", "DESC"]]
    });

    res.json(applications.map(serializeApplication));
  } catch (error) {
    console.error("list teacher applications error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load applications" });
  }
};

exports.listApplications = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const {
      announcementId,
      status,
      teacherId,
      search
    } = req.query || {};

    const where = {};
    if (announcementId) {
      where.announcementId = Number(announcementId);
    }
    if (status) {
      where.status = status;
    }
    if (teacherId) {
      where.teacherId = Number(teacherId);
    }

    const applications = await AnnouncementApplication.findAll({
      where,
      include: [
        {
          model: Announcement,
          as: "announcement",
          include: [{ model: Position, as: "position" }]
        },
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["submittedAt", "DESC"]]
    });

    const data = applications
      .map(serializeApplication)
      .filter((item) => {
        if (!search) return true;
        const query = search.toLowerCase();
        const haystack = [
          item.applicationCode,
          item.teacher?.email,
          item.announcement?.school,
          item.announcement?.position?.title,
          item.announcement?.position?.code
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });

    res.json(data);
  } catch (error) {
    console.error("list applications error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load applications" });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const { status, note } = req.body || {};

    const application = await AnnouncementApplication.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!application) {
      await transaction.rollback();
      return res.status(404).json({ message: "Application not found" });
    }

    const nextStatus = status;
    if (!nextStatus) {
      await transaction.rollback();
      return res.status(400).json({ message: "status is required" });
    }

    if (nextStatus === "accepted") {
      const existingAccepted = await AnnouncementApplication.findOne({
        where: {
          teacherId: application.teacherId,
          status: "accepted",
          id: { [Op.ne]: application.id }
        },
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (existingAccepted) {
        await transaction.rollback();
        return res.status(400).json({ message: "This teacher already has an accepted application." });
      }
    }

    await application.update(
      {
        status: nextStatus,
        decisionNote: note || null,
        decisionBy: req.user.id,
        decidedAt: new Date()
      },
      { transaction }
    );

    const teacherId = application.teacherId;
    const applicationCode = application.applicationCode;

    await transaction.commit();

    let responseApplication = application;
    try {
      const reloaded = await AnnouncementApplication.findByPk(id, {
        include: [
          {
            model: Announcement,
            as: "announcement",
            include: [{ model: Position, as: "position" }]
          },
          {
            model: User,
            as: "teacher",
            attributes: ["id", "email"]
          }
        ]
      });

      if (reloaded) {
        responseApplication = reloaded;
      }
    } catch (reloadError) {
      console.error("reload application error:", reloadError);
    }

    try {
      await documentActionLogService.createLog({
        teacherId,
        actorId: req.user.id,
        actorRole: req.user.role,
        section: "announcements",
        action: `application_${nextStatus}`,
        details: note ? `Application ${applicationCode} marked ${nextStatus}. Note: ${note}` : `Application ${applicationCode} marked ${nextStatus}`
      });
    } catch (logError) {
      console.error("update application log error:", logError);
    }

    res.json(serializeApplication(responseApplication));
  } catch (error) {
    await transaction.rollback();
    console.error("update application status error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to update application" });
  }
};

exports.getApplicationsForAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const { id } = req.params;
    const applications = await AnnouncementApplication.findAll({
      where: { announcementId: Number(id) },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["submittedAt", "ASC"]]
    });

    res.json(applications.map(serializeApplication));
  } catch (error) {
    console.error("get announcement applications error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load applications" });
  }
};
