const { Op } = require("sequelize");
const {
  sequelize,
  TeacherIER,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  User,
  Position
} = require("../models");
const { calculateYears } = require("../models/teacherexperience");
const documentActionLogService = require("./documentactionlogs.service");
const db = require("../db");

const REMARK_STATUSES = ["pending", "qualified", "disqualified"];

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

function derivePerformanceStatus(rating) {
  if (rating == null || Number.isNaN(Number(rating))) {
    return "Not evaluated";
  }

  const numeric = Number(rating);
  if (numeric >= 4.5) return `Outstanding (${numeric.toFixed(2)})`;
  if (numeric >= 3.5) return `Very Satisfactory (${numeric.toFixed(2)})`;
  if (numeric >= 2.5) return `Satisfactory (${numeric.toFixed(2)})`;
  if (numeric >= 1.5) return `Unsatisfactory (${numeric.toFixed(2)})`;
  if (numeric >= 1) return `Poor (${numeric.toFixed(2)})`;
  return `Not evaluated (${numeric.toFixed(2)})`;
}

async function fetchLatestPerformance(teacherId) {
  const approvedResult = await db.query(
    `SELECT id, year, rating, status
     FROM ipcrf
     WHERE teacher_id = $1 AND status = 'approved'
     ORDER BY year DESC, id DESC
     LIMIT 1;`,
    [teacherId]
  );

  if (approvedResult.rows.length) {
    return approvedResult.rows[0];
  }

  const recentResult = await db.query(
    `SELECT id, year, rating, status
     FROM ipcrf
     WHERE teacher_id = $1
     ORDER BY year DESC, id DESC
     LIMIT 1;`,
    [teacherId]
  );

  return recentResult.rows[0] || null;
}

function buildApplicationCode({ gradeLevel, targetPosition, applicationYear, sequenceNumber }) {
  const gradeSegment = sanitizeSegment(gradeLevel, "UNK");
  const targetSegment = sanitizeSegment(targetPosition, "UNK");
  const sequenceSegment = String(sequenceNumber).padStart(4, "0");
  return `${gradeSegment}-${targetSegment}-${applicationYear}-${sequenceSegment}`;
}

async function getNextSequence(applicationYear, transaction) {
  const lastEntry = await TeacherIER.findOne({
    where: { applicationYear },
    order: [["sequenceNumber", "DESC"]],
    transaction,
    lock: transaction.LOCK.UPDATE
  });

  if (!lastEntry) {
    return 1;
  }

  return lastEntry.sequenceNumber + 1;
}

async function sumTrainingHours(teacherId, transaction) {
  const records = await TeacherTraining.findAll({
    where: { teacherId, status: "Approved" },
    attributes: ["hours"],
    transaction
  });

  return records.reduce((total, record) => total + (Number(record.hours) || 0), 0);
}

async function sumExperienceYears(teacherId, transaction) {
  const records = await TeacherExperience.findAll({
    where: { teacherId, status: "Approved" },
    attributes: ["startDate", "endDate", "isCurrent"],
    transaction
  });

  return records.reduce((total, record) => {
    const years = calculateYears(record.startDate, record.endDate, record.isCurrent);
    return total + (Number.isFinite(years) ? years : 0);
  }, 0);
}

function ensureApprovedRecord(record, label) {
  if (!record) {
    const err = new Error(`${label} record not found or not approved for this teacher.`);
    err.status = 400;
    throw err;
  }
}

exports.createEntry = async (req, res) => {
  const {
    teacherId,
    gradeLevel,
    positionId,
    applicationYear,
    educationId,
    trainingId,
    experienceId,
    eligibilityId
  } = req.body || {};

  if (!teacherId) {
    return res.status(400).json({ message: "teacherId is required" });
  }

  const teacher = await User.findByPk(teacherId);
  if (!teacher) {
    return res.status(404).json({ message: "Teacher not found" });
  }

  if (!positionId) {
    return res.status(400).json({ message: "positionId is required" });
  }

  const position = await Position.findOne({ where: { id: positionId, isActive: true } });
  if (!position) {
    return res.status(404).json({ message: "Position not found or inactive" });
  }

  const existing = await TeacherIER.findOne({ where: { teacherId } });
  if (existing) {
    return res.status(409).json({ message: "Teacher already has an IER entry" });
  }

  const normalizedYear = Number(applicationYear) || new Date().getFullYear();

  const transaction = await sequelize.transaction();

  try {
    const [education, training, experience, eligibility] = await Promise.all([
      educationId
        ? TeacherEducation.findOne({
            where: { id: educationId, teacherId, status: "Approved" },
            transaction
          })
        : null,
      trainingId
        ? TeacherTraining.findOne({
            where: { id: trainingId, teacherId, status: "Approved" },
            transaction
          })
        : null,
      experienceId
        ? TeacherExperience.findOne({
            where: { id: experienceId, teacherId, status: "Approved" },
            transaction
          })
        : null,
      eligibilityId
        ? TeacherEligibility.findOne({
            where: { id: eligibilityId, teacherId, status: "Approved" },
            transaction
          })
        : null
    ]);

    ensureApprovedRecord(education, "Education");
    ensureApprovedRecord(training, "Training");
    ensureApprovedRecord(experience, "Experience");
    ensureApprovedRecord(eligibility, "Eligibility");

    const [trainingHoursTotal, experienceYearsRaw, performanceRecord, sequenceNumber] = await Promise.all([
      sumTrainingHours(teacherId, transaction),
      sumExperienceYears(teacherId, transaction),
      fetchLatestPerformance(teacherId),
      getNextSequence(normalizedYear, transaction)
    ]);

    const performanceStatus = performanceRecord
      ? derivePerformanceStatus(performanceRecord.rating)
      : "Not evaluated";

    const applicationCode = buildApplicationCode({
      gradeLevel,
      targetPosition: position.code,
      applicationYear: normalizedYear,
      sequenceNumber
    });

    const entry = await TeacherIER.create(
      {
        teacherId,
        gradeLevel: gradeLevel ? gradeLevel.trim() : null,
        positionId: position.id,
        targetPosition: position.title,
        applicationYear: normalizedYear,
        sequenceNumber,
        applicationCode,
        selectedEducationId: education.id,
        selectedTrainingId: training.id,
        selectedExperienceId: experience.id,
        selectedEligibilityId: eligibility.id,
        trainingHoursTotal,
        experienceYearsTotal: parseFloat(Number(experienceYearsRaw || 0).toFixed(2)),
        performanceStatus
      },
      { transaction }
    );

    await transaction.commit();

    try {
      await documentActionLogService.createLog({
        teacherId,
        actorId: req.user.id,
        actorRole: req.user.role,
        section: "ier",
        action: "created",
        details: `Added to IER (${position.title}) with application code ${applicationCode}`
      });
    } catch (logError) {
      console.error("IER create log error:", logError);
    }

    return res.status(201).json(entry);
  } catch (error) {
    await transaction.rollback();
    console.error("IER create error:", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to create IER entry" });
  }
};

exports.listEntries = async (req, res) => {
  try {
    const {
      position,
      positionId,
      gradeLevel,
      status,
      year,
      search,
      teacherIds,
      view
    } = req.query || {};

    const where = {};

    const numericPositionId = Number(positionId);
    if (!Number.isNaN(numericPositionId) && positionId) {
      where.positionId = numericPositionId;
    } else if (position) {
      where.targetPosition = { [Op.iLike]: `%${position.trim()}%` };
    }

    if (gradeLevel) {
      where.gradeLevel = { [Op.iLike]: `%${gradeLevel.trim()}%` };
    }

    if (status && REMARK_STATUSES.includes(status)) {
      where.remarkStatus = status;
    }

    const numericYear = Number(year);
    if (!Number.isNaN(numericYear) && year) {
      where.applicationYear = numericYear;
    }

    const ids = typeof teacherIds === "string" && teacherIds.length
      ? teacherIds
          .split(",")
          .map((value) => Number(value.trim()))
          .filter((value) => !Number.isNaN(value))
      : [];

    if (ids.length) {
      where.teacherId = { [Op.in]: ids };
    }

    const include = [
      {
        model: User,
        as: "teacher",
        attributes: ["id", "email", "roleId"]
      },
      {
        model: TeacherEducation,
        as: "selectedEducation",
        attributes: ["id", "level", "degreeTitle", "school", "yearGraduated"]
      },
      {
        model: TeacherTraining,
        as: "selectedTraining",
        attributes: ["id", "title", "provider", "hours", "startDate", "endDate"]
      },
      {
        model: TeacherExperience,
        as: "selectedExperience",
        attributes: ["id", "employerName", "positionTitle", "experienceType", "startDate", "endDate", "isCurrent"]
      },
      {
        model: TeacherEligibility,
        as: "selectedEligibility",
        attributes: ["id", "eligibilityType", "prcLicenseNumber", "examinationDate", "rating"]
      },
      {
        model: Position,
        as: "position",
        attributes: ["id", "code", "title", "displayOrder", "isActive"]
      },
      {
        model: User,
        as: "remarkAuthor",
        attributes: ["id", "email", "roleId"]
      }
    ];

    const entries = await TeacherIER.findAll({
      where,
      include,
      order: [
        [{ model: Position, as: "position" }, "displayOrder", "ASC"],
        ["targetPosition", "ASC"],
        ["applicationYear", "ASC"],
        ["sequenceNumber", "ASC"]
      ]
    });

    const sanitizedEntries = entries
      .map((entry) => entry.toJSON())
      .filter((entry) => {
        if (!search) return true;
        const query = search.trim().toLowerCase();
        const haystack = [
          entry.applicationCode,
          entry.gradeLevel,
          entry.targetPosition,
          entry.position?.title,
          entry.position?.code,
          entry.teacher?.email
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });

    if (view === "summary") {
      // reduce payload for summary use-cases
      return res.json(
        sanitizedEntries.map((entry) => ({
          id: entry.id,
          teacherId: entry.teacherId,
          applicationCode: entry.applicationCode,
          applicationYear: entry.applicationYear,
          sequenceNumber: entry.sequenceNumber,
          gradeLevel: entry.gradeLevel,
          targetPosition: entry.targetPosition,
          remarkStatus: entry.remarkStatus,
          performanceStatus: entry.performanceStatus,
          trainingHoursTotal: entry.trainingHoursTotal,
          experienceYearsTotal: entry.experienceYearsTotal,
          selectedEducation: entry.selectedEducation,
          selectedTraining: entry.selectedTraining,
          selectedExperience: entry.selectedExperience,
          selectedEligibility: entry.selectedEligibility,
          position: entry.position,
          teacher: entry.teacher,
          remarkAuthor: entry.remarkAuthor,
          remarkNote: entry.remarkNote,
          remarkedAt: entry.remarkedAt
        }))
      );
    }

    return res.json(sanitizedEntries);
  } catch (error) {
    console.error("IER list error:", error);
    return res.status(500).json({ message: "Failed to list IER entries" });
  }
};

exports.getEntry = async (req, res) => {
  const { id } = req.params;

  const entry = await TeacherIER.findByPk(id, {
    include: [
      {
        model: User,
        as: "teacher",
        attributes: ["id", "email", "roleId"]
      },
      {
        model: TeacherEducation,
        as: "selectedEducation"
      },
      {
        model: TeacherTraining,
        as: "selectedTraining"
      },
      {
        model: TeacherExperience,
        as: "selectedExperience"
      },
      {
        model: TeacherEligibility,
        as: "selectedEligibility"
      },
      {
        model: Position,
        as: "position"
      },
      {
        model: User,
        as: "remarkAuthor",
        attributes: ["id", "email", "roleId"]
      }
    ]
  });

  if (!entry) {
    return res.status(404).json({ message: "IER entry not found" });
  }

  const teacherId = entry.teacherId;

  const [educationOptions, trainingRecords, experienceRecords, eligibilityOptions, performanceRecords] = await Promise.all([
    TeacherEducation.findAll({
      where: { teacherId, status: "Approved" },
      order: [["createdAt", "DESC"]]
    }),
    TeacherTraining.findAll({
      where: { teacherId, status: "Approved" },
      order: [["startDate", "DESC"]]
    }),
    TeacherExperience.findAll({
      where: { teacherId, status: "Approved" },
      order: [["startDate", "DESC"]]
    }),
    TeacherEligibility.findAll({
      where: { teacherId, status: "Approved" },
      order: [["createdAt", "DESC"]]
    }),
    db.query(
      `SELECT id, year, rating, status, file_path
       FROM ipcrf
       WHERE teacher_id = $1
       ORDER BY year DESC, id DESC;`,
      [teacherId]
    )
  ]);

  return res.json({
    entry: entry.toJSON(),
    educationOptions,
    trainingRecords,
    experienceRecords,
    eligibilityOptions,
    performanceRecords: performanceRecords.rows
  });
};

exports.deleteEntry = async (req, res) => {
  const { id } = req.params;

  const entry = await TeacherIER.findByPk(id);

  if (!entry) {
    return res.status(404).json({ message: "IER entry not found" });
  }

  const teacherId = entry.teacherId;

  await entry.destroy();

  try {
    await documentActionLogService.createLog({
      teacherId,
      actorId: req.user.id,
      actorRole: req.user.role,
      section: "ier",
      action: "deleted",
      details: `Removed from IER (application code ${entry.applicationCode})`
    });
  } catch (logError) {
    console.error("IER delete log error:", logError);
  }

  return res.status(204).send();
};

exports.setRemark = async (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body || {};

  if (!status || !REMARK_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid remark status" });
  }

  const entry = await TeacherIER.findByPk(id);
  if (!entry) {
    return res.status(404).json({ message: "IER entry not found" });
  }

  entry.remarkStatus = status;
  entry.remarkBy = req.user.id;
  entry.remarkRole = req.user.role;
  entry.remarkedAt = new Date();
  entry.remarkNote = note ? String(note).trim() || null : null;

  await entry.save();

  try {
    await documentActionLogService.createLog({
      teacherId: entry.teacherId,
      actorId: req.user.id,
      actorRole: req.user.role,
      section: "ier",
      action: `marked_${status}`,
      details: note ? `Marked as ${status}. Note: ${note}` : `Marked as ${status}`
    });
  } catch (logError) {
    console.error("IER remark log error:", logError);
  }

  return res.json(entry);
};

exports.getEntryForTeacher = async (req, res) => {
  const { teacherId } = req.params;

  const entry = await TeacherIER.findOne({
    where: { teacherId },
    include: [
      {
        model: User,
        as: "teacher",
        attributes: ["id", "email", "roleId"]
      },
      {
        model: Position,
        as: "position"
      }
    ]
  });

  if (!entry) {
    return res.json(null);
  }

  return res.json(entry);
};
