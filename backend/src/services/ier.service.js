const { Op } = require("sequelize");
const {
  sequelize,
  TeacherIER,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  User,
<<<<<<< HEAD
  Position
=======
  AnnouncementApplication,
  TeacherAnnouncement
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
const APPLICATION_STATUS_PRIORITY = {
  accepted: 0,
  submitted: 1,
  rejected: 2,
  default: 3
};

async function resetApplicationToSubmittedForTeacher({ teacherId, actorId, actorRole }) {
  if (!teacherId) return null;

  const application = await AnnouncementApplication.findOne({
    where: {
      teacherId,
      status: { [Op.ne]: "submitted" }
    },
    order: [
      ["processedAt", "DESC"],
      ["id", "DESC"]
    ],
    include: [{ model: TeacherAnnouncement, as: "announcement" }]
  });

  if (!application) return null;

  application.status = "submitted";
  application.processedAt = null;
  await application.save();

  try {
    await documentActionLogService.createLog({
      teacherId,
      actorId,
      actorRole,
      section: "applications",
      action: "application_reset",
      details: `Application ${application.applicationCode || application.id} reopened for review`
    });
  } catch (logError) {
    console.error("Application reset log error:", logError);
  }

  return application;
}

const IER_ENTRY_INCLUDE = [
  {
    model: User,
    as: "teacher",
    attributes: ["id", "email", "roleId", "firstName", "middleName", "lastName"]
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

  if (enriched.teacher) {
    const { firstName, middleName, lastName, email } = enriched.teacher;
    const nameParts = [firstName, middleName, lastName].filter(Boolean);
    const derived = nameParts.length ? nameParts.join(" ") : null;
    enriched.teacher.fullName = derived || email || null;
  }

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
<<<<<<< HEAD
    positionId,
=======
    gradeLevelCode,
    targetPosition,
    targetPositionCode,
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
<<<<<<< HEAD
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
=======
    const error = new Error("Teacher not found");
    error.status = 404;
    throw error;
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
<<<<<<< HEAD
      gradeLevel,
      targetPosition: position.code,
=======
      gradeLevel: gradeForCode,
      targetPosition: targetForCode,
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      applicationYear: normalizedYear,
      sequenceNumber
    });

    const entry = await TeacherIER.create(
      {
        teacherId,
<<<<<<< HEAD
        gradeLevel: gradeLevel ? gradeLevel.trim() : null,
        positionId: position.id,
        targetPosition: position.title,
=======
        gradeLevel: storedGradeLevel,
        targetPosition: storedTargetPosition,
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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

<<<<<<< HEAD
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
=======
    if (managedTransaction) {
      await transaction.commit();
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
        attributes: ["id", "email", "roleId", "firstName", "middleName", "lastName"]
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

<<<<<<< HEAD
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
=======
    const sanitizedEntries = entries.map((entry) => serializeIerEntry(entry));

    const teacherIdsForAnnouncements = sanitizedEntries.map((entry) => entry.teacherId).filter(Boolean);
    const announcementByTeacher = new Map();

    if (teacherIdsForAnnouncements.length) {
      const applications = await AnnouncementApplication.findAll({
        where: { teacherId: { [Op.in]: teacherIdsForAnnouncements } },
        include: [
          {
            model: TeacherAnnouncement,
            as: "announcement"
          }
        ],
        order: [
          ["processedAt", "DESC"],
          ["submittedAt", "DESC"],
          ["id", "DESC"]
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
        ]
      });

      const rank = (status) => APPLICATION_STATUS_PRIORITY[status] ?? APPLICATION_STATUS_PRIORITY.default;

      applications.forEach((application) => {
        const teacherId = application.teacherId;
        const current = announcementByTeacher.get(teacherId);
        if (current && rank(current.status) <= rank(application.status)) {
          return;
        }

        const serialized = typeof application.toJSON === "function" ? application.toJSON() : application;
        const announcement = serialized.announcement
          ? {
              id: serialized.announcement.id,
              title: serialized.announcement.title,
              positionCode: serialized.announcement.positionCode,
              gradeLevelCode: serialized.announcement.gradeLevelCode,
              status: serialized.announcement.status,
              deadline: serialized.announcement.deadline,
              school: serialized.announcement.school
            }
          : null;

        announcementByTeacher.set(teacherId, {
          id: serialized.id,
          status: serialized.status,
          applicationCode: serialized.applicationCode,
          applicationYear: serialized.applicationYear,
          sequenceNumber: serialized.sequenceNumber,
          submittedAt: serialized.submittedAt,
          processedAt: serialized.processedAt,
          announcement,
          title: announcement?.title || null
        });
      });
    }

    const withAnnouncements = sanitizedEntries.map((entry) => {
      const announcementInfo = announcementByTeacher.get(entry.teacherId) || null;
      return {
        ...entry,
        announcement: announcementInfo?.announcement || null,
        announcementTitle: announcementInfo?.title || null,
        application: announcementInfo || null
      };
    });

    const filteredBySearch = withAnnouncements.filter((entry) => {
      if (!search) return true;
      const query = search.trim().toLowerCase();
      const haystack = [
        entry.applicationCode,
        entry.gradeLevel,
        entry.gradeLevelCode,
        entry.targetPosition,
        entry.targetPositionCode,
        entry.teacher?.email,
        entry.announcementTitle,
        entry.announcement?.school
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    if (view === "summary") {
      return res.json(
        filteredBySearch.map((entry) => ({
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
          position: entry.position,
          teacher: entry.teacher,
          remarkAuthor: entry.remarkAuthor,
          remarkNote: entry.remarkNote,
          remarkedAt: entry.remarkedAt,
          announcement: entry.announcement,
          announcementTitle: entry.announcementTitle,
          application: entry.application
        }))
      );
    }

    return res.json(filteredBySearch);
  } catch (error) {
    console.error("IER list error:", error);
    return res.status(500).json({ message: "Failed to list IER entries" });
  }
};

exports.getEntry = async (req, res) => {
  const { id } = req.params;

  const entry = await TeacherIER.findByPk(id, {
<<<<<<< HEAD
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
=======
    include: IER_ENTRY_INCLUDE
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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

  // Reopen the linked application (if any) so it returns to submitted state for review.
  try {
    await resetApplicationToSubmittedForTeacher({
      teacherId,
      actorId: req.user.id,
      actorRole: req.user.role
    });
  } catch (resetError) {
    console.error("IER reset application error:", resetError);
  }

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

<<<<<<< HEAD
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
=======
  if (Number.isNaN(teacherId) || teacherId <= 0) {
    return res.status(400).json({ message: "Invalid teacher identifier" });
  }

  const entry = await findTeacherIerEntry(teacherId);
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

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
