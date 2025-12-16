const { Op } = require("sequelize");
const {
  sequelize,
  TeacherIER,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  User
} = require("../models");
const { calculateYears } = require("../models/teacherexperience");
const documentActionLogService = require("./documentactionlogs.service");
const db = require("../db");
const {
  resolvePosition,
  attachPositionMeta
} = require("../constants/positionTitles");
const {
  resolveGradeLevel,
  attachGradeLevelMeta
} = require("../constants/gradeLevels");

const REMARK_STATUSES = ["pending", "qualified", "disqualified"];

const IER_ENTRY_INCLUDE = [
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
    attributes: [
      "id",
      "employerName",
      "positionTitle",
      "experienceType",
      "startDate",
      "endDate",
      "isCurrent"
    ]
  },
  {
    model: TeacherEligibility,
    as: "selectedEligibility",
    attributes: [
      "id",
      "eligibilityType",
      "prcLicenseNumber",
      "examinationDate",
      "rating"
    ]
  },
  {
    model: User,
    as: "remarkAuthor",
    attributes: ["id", "email", "roleId"]
  }
];

function serializeExperience(record) {
  if (!record) return record;
  if (typeof record.toJSON === "function") {
    return attachPositionMeta(record.toJSON());
  }
  return attachPositionMeta(record);
}

function serializeIerEntry(entry) {
  if (!entry) return null;
  const plain = typeof entry.toJSON === "function" ? entry.toJSON() : entry;
  const withGradeMeta = attachGradeLevelMeta(plain, { labelKey: "gradeLevel", codeKey: "gradeLevelCode" });
  const enriched = attachPositionMeta(withGradeMeta, { labelKey: "targetPosition", codeKey: "targetPositionCode" });

  if (enriched.selectedExperience) {
    enriched.selectedExperience = attachPositionMeta(enriched.selectedExperience);
  }

  return enriched;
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

async function findTeacherIerEntry(teacherId) {
  if (!teacherId) {
    return null;
  }

  return TeacherIER.findOne({
    where: { teacherId },
    include: IER_ENTRY_INCLUDE
  });
}

function buildApplicationCode({ gradeLevel, targetPosition, applicationYear, sequenceNumber }) {
  const gradeMeta = resolveGradeLevel({ code: gradeLevel, label: gradeLevel });
  const positionMeta = resolvePosition({ code: targetPosition, label: targetPosition });
  const gradeSegment = sanitizeSegment(gradeMeta ? gradeMeta.code : gradeLevel, "UNK");
  const targetSegment = sanitizeSegment(positionMeta ? positionMeta.code : targetPosition, "UNK");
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

async function createIerEntry(payload, actor = {}, options = {}) {
  const {
    teacherId,
    gradeLevel,
    gradeLevelCode,
    targetPosition,
    targetPositionCode,
    applicationYear,
    educationId,
    trainingId,
    experienceId,
    eligibilityId
  } = payload || {};

  if (!teacherId) {
    const error = new Error("teacherId is required");
    error.status = 400;
    throw error;
  }

  const teacher = await User.findByPk(teacherId, { transaction: options.transaction });
  if (!teacher) {
    const error = new Error("Teacher not found");
    error.status = 404;
    throw error;
  }

  const existing = await TeacherIER.findOne({ where: { teacherId }, transaction: options.transaction });
  if (existing) {
    const error = new Error("Teacher already has an IER entry");
    error.status = 409;
    throw error;
  }

  const normalizedYear = Number(applicationYear) || new Date().getFullYear();
  const positionMeta = resolvePosition({ code: targetPositionCode, label: targetPosition });
  if (targetPositionCode && !positionMeta) {
    const error = new Error("Invalid target position code");
    error.status = 400;
    throw error;
  }

  const gradeMeta = resolveGradeLevel({ code: gradeLevelCode, label: gradeLevel });
  if (!gradeMeta) {
    const error = new Error("Invalid grade level");
    error.status = 400;
    throw error;
  }

  const storedTargetPosition = positionMeta
    ? positionMeta.label
    : targetPosition
      ? String(targetPosition).trim() || null
      : null;
  const storedGradeLevel = gradeMeta.label;

  const managedTransaction = !options.transaction;
  const transaction = options.transaction || (await sequelize.transaction());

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

    const targetForCode = positionMeta ? positionMeta.code : storedTargetPosition;
    const gradeForCode = gradeMeta.code;

    const applicationCode = buildApplicationCode({
      gradeLevel: gradeForCode,
      targetPosition: targetForCode,
      applicationYear: normalizedYear,
      sequenceNumber
    });

    const entry = await TeacherIER.create(
      {
        teacherId,
        gradeLevel: storedGradeLevel,
        targetPosition: storedTargetPosition,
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

    if (managedTransaction) {
      await transaction.commit();
    }

    if (!options.skipLog) {
      try {
        await documentActionLogService.createLog({
          teacherId,
          actorId: actor?.id || null,
          actorRole: actor?.role || null,
          section: "ier",
          action: "created",
          details: `Added to IER with application code ${applicationCode}`
        });
      } catch (logError) {
        console.error("IER create log error:", logError);
      }
    }

    return entry;
  } catch (error) {
    if (managedTransaction) {
      await transaction.rollback();
    }
    throw error;
  }
}

exports.createEntry = async (req, res) => {
  try {
    const entry = await createIerEntry(req.body || {}, req.user || {});
    return res.status(201).json(serializeIerEntry(entry));
  } catch (error) {
    console.error("IER create error:", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to create IER entry" });
  }
};

exports.listEntries = async (req, res) => {
  try {
    const {
      position,
      gradeLevel,
      status,
      year,
      search,
      teacherIds,
      view
    } = req.query || {};

    const where = {};

    if (position) {
      where.targetPosition = { [Op.iLike]: `%${position.trim()}%` };
    }

    if (gradeLevel) {
      const gradeFilterMeta = resolveGradeLevel({ code: gradeLevel, label: gradeLevel });
      if (gradeFilterMeta) {
        where.gradeLevel = gradeFilterMeta.label;
      } else {
        where.gradeLevel = { [Op.iLike]: `%${gradeLevel.trim()}%` };
      }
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
        model: User,
        as: "remarkAuthor",
        attributes: ["id", "email", "roleId"]
      }
    ];

    const entries = await TeacherIER.findAll({
      where,
      include,
      order: [
        ["targetPosition", "ASC"],
        ["applicationYear", "ASC"],
        ["sequenceNumber", "ASC"]
      ]
    });

    const sanitizedEntries = entries
      .map((entry) => serializeIerEntry(entry))
      .filter((entry) => {
        if (!search) return true;
        const query = search.trim().toLowerCase();
        const haystack = [
          entry.applicationCode,
          entry.gradeLevel,
          entry.gradeLevelCode,
          entry.targetPosition,
          entry.targetPositionCode,
          entry.teacher?.email
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });

    if (view === "summary") {
      return res.json(
        sanitizedEntries.map((entry) => ({
          id: entry.id,
          teacherId: entry.teacherId,
          applicationCode: entry.applicationCode,
          applicationYear: entry.applicationYear,
          sequenceNumber: entry.sequenceNumber,
          gradeLevel: entry.gradeLevel,
          gradeLevelCode: entry.gradeLevelCode,
          targetPosition: entry.targetPosition,
          targetPositionCode: entry.targetPositionCode,
          remarkStatus: entry.remarkStatus,
          performanceStatus: entry.performanceStatus,
          trainingHoursTotal: entry.trainingHoursTotal,
          experienceYearsTotal: entry.experienceYearsTotal,
          selectedEducation: entry.selectedEducation,
          selectedTraining: entry.selectedTraining,
          selectedExperience: entry.selectedExperience,
          selectedEligibility: entry.selectedEligibility,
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
    include: IER_ENTRY_INCLUDE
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
    entry: serializeIerEntry(entry),
    educationOptions,
    trainingRecords,
    experienceRecords: experienceRecords.map(serializeExperience),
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

  return res.json(serializeIerEntry(entry));
};

exports.getEntryForTeacher = async (req, res) => {
  const teacherId = Number(req.params.teacherId);

  if (Number.isNaN(teacherId) || teacherId <= 0) {
    return res.status(400).json({ message: "Invalid teacher identifier" });
  }

  const entry = await findTeacherIerEntry(teacherId);

  if (!entry) {
    return res.json(null);
  }

  return res.json(serializeIerEntry(entry));
};

exports.getEntryForSelf = async (req, res) => {
  const entry = await findTeacherIerEntry(req.user.id);

  if (!entry) {
    return res.json(null);
  }

  if (req.user.role !== "teacher" && entry.teacherId !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

  return res.json(serializeIerEntry(entry));
};

module.exports.createIerEntry = createIerEntry;
