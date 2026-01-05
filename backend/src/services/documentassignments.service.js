const {
  DocumentAssignment,
  User,
  TeacherEducation,
  TeacherEligibility,
  TeacherTraining,
  TeacherExperience,
  Achievement
} = require("../models");
const db = require("../db");
const documentActionLogService = require("./documentactionlogs.service");
const { attachPositionMeta } = require("../constants/positionTitles");

const assignmentIncludes = [
  {
    model: User,
    as: "teacher",
    attributes: ["id", "email", "roleId"]
  },
  {
    model: User,
    as: "assessor",
    attributes: ["id", "email", "roleId"]
  },
  {
    model: User,
    as: "assignedByUser",
    attributes: ["id", "email", "roleId"]
  }
];

async function validateTeacher(teacherId) {
  const teacher = await User.findOne({
    where: {
      id: teacherId,
      roleId: "teacher"
    }
  });

  if (!teacher) {
    const err = new Error("Teacher not found");
    err.status = 404;
    throw err;
  }

  return teacher;
}

async function validateAssessor(assessorId) {
  const assessor = await User.findOne({
    where: {
      id: assessorId,
      roleId: "assessor"
    }
  });

  if (!assessor) {
    const err = new Error("Assessor not found");
    err.status = 404;
    throw err;
  }

  return assessor;
}

async function logAssignmentAction({
  teacherId,
  actorId,
  actorRole,
  action,
  details
}) {
  await documentActionLogService.createLog({
    teacherId,
    actorId,
    actorRole,
    section: "assignment",
    action,
    details
  });
}

exports.listAssignments = async () => {
  const assignments = await DocumentAssignment.findAll({
    include: assignmentIncludes,
    order: [
      [{ model: User, as: "teacher" }, "email", "ASC"],
      ["updatedAt", "DESC"]
    ]
  });

  return assignments;
};

exports.assignTeacher = async ({
  teacherId,
  assessorId,
  actor
}) => {
  if (!teacherId || !assessorId) {
    const err = new Error("teacherId and assessorId are required");
    err.status = 400;
    throw err;
  }

  const [teacher, assessor] = await Promise.all([
    validateTeacher(teacherId),
    validateAssessor(assessorId)
  ]);

  const existing = await DocumentAssignment.findOne({
    where: { teacherId }
  });

  if (existing) {
    const previousAssessorId = existing.assessorId;
    if (previousAssessorId === assessorId) {
        return existing.reload({ include: assignmentIncludes });
    }

    existing.assessorId = assessorId;
    existing.assignedBy = actor.id;
    await existing.save();

    const previousAssessor = await User.findByPk(previousAssessorId, {
      attributes: ["id", "email"]
    });

    await logAssignmentAction({
      teacherId,
      actorId: actor.id,
      actorRole: actor.role,
      action: "reassigned",
      details: `Reassigned from ${previousAssessor?.email || `assessor #${previousAssessorId}`} to ${assessor.email}`
    });

    await existing.reload({ include: assignmentIncludes });
    return existing;
  }

  const assignment = await DocumentAssignment.create({
    teacherId,
    assessorId,
    assignedBy: actor.id
  });

  await logAssignmentAction({
    teacherId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "assigned",
    details: `Assigned to ${assessor.email}`
  });

  await assignment.reload({ include: assignmentIncludes });
  return assignment;
};

exports.removeAssignment = async ({ teacherId, actor }) => {
  if (!teacherId) {
    const err = new Error("teacherId is required");
    err.status = 400;
    throw err;
  }

  const assignment = await DocumentAssignment.findOne({
    where: { teacherId },
    include: [
      {
        model: User,
        as: "assessor",
        attributes: ["id", "email"]
      }
    ]
  });

  if (!assignment) {
    const err = new Error("Assignment not found");
    err.status = 404;
    throw err;
  }

  const assessorEmail = assignment.assessor?.email || `assessor #${assignment.assessorId}`;

  await assignment.destroy();

  await logAssignmentAction({
    teacherId,
    actorId: actor.id,
    actorRole: actor.role,
    action: "unassigned",
    details: `Removed assignment (previous assessor ${assessorEmail})`
  });

  return { success: true };
};

exports.getAssignmentForTeacher = async ({ teacherId }) => {
  if (!teacherId) {
    const err = new Error("teacherId is required");
    err.status = 400;
    throw err;
  }

  const assignment = await DocumentAssignment.findOne({
    where: { teacherId },
    include: assignmentIncludes
  });

  return assignment;
};

exports.getAssignmentsForAssessor = async ({ assessorId }) => {
  if (!assessorId) {
    const err = new Error("assessorId is required");
    err.status = 400;
    throw err;
  }

  await validateAssessor(assessorId);

  const assignments = await DocumentAssignment.findAll({
    where: { assessorId },
    include: assignmentIncludes,
    order: [["updatedAt", "DESC"]]
  });

  return assignments;
};

function serializeRecords(records) {
  return records.map((record) => {
    const plain = typeof record.get === "function" ? record.get({ plain: true }) : record;
    if (plain && typeof plain === "object" && Object.prototype.hasOwnProperty.call(plain, "positionTitle")) {
      return attachPositionMeta(plain);
    }
    return plain;
  });
}

exports.getTeacherDocumentsBundle = async ({ teacherId, requester }) => {
  const numericTeacherId = Number(teacherId);

  if (!teacherId || Number.isNaN(numericTeacherId)) {
    const err = new Error("teacherId is required");
    err.status = 400;
    throw err;
  }

  const teacher = await User.findOne({
    where: { id: numericTeacherId, roleId: "teacher" },
    attributes: ["id", "email", "roleId", "createdAt", "updatedAt"]
  });

  if (!teacher) {
    const err = new Error("Teacher not found");
    err.status = 404;
    throw err;
  }

  const assignment = await DocumentAssignment.findOne({
    where: { teacherId: numericTeacherId },
    include: assignmentIncludes
  });

  const role = requester?.role;
  const requesterId = requester?.id;

  if (role === "assessor") {
    if (!assignment || assignment.assessorId !== requesterId) {
      const err = new Error("Forbidden");
      err.status = 403;
      throw err;
    }
  } else if (role === "teacher") {
    if (requesterId !== numericTeacherId) {
      const err = new Error("Forbidden");
      err.status = 403;
      throw err;
    }
  } else if (role !== "admin") {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }

  const [educationRecords, eligibilityRecords, trainingRecords, experienceRecords, achievementRecords, ipcrfResult] = await Promise.all([
    TeacherEducation.findAll({
      where: { teacherId: numericTeacherId },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["createdAt", "DESC"]]
    }),
    TeacherEligibility.findAll({
      where: { teacherId: numericTeacherId },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["examinationDate", "DESC"], ["createdAt", "DESC"]]
    }),
    TeacherTraining.findAll({
      where: { teacherId: numericTeacherId },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["startDate", "DESC"], ["createdAt", "DESC"]]
    }),
    TeacherExperience.findAll({
      where: { teacherId: numericTeacherId },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["startDate", "DESC"], ["createdAt", "DESC"]]
    }),
    Achievement.findAll({
      where: { teacherId: numericTeacherId },
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["createdAt", "DESC"]]
    }),
    db.query(
      `
        SELECT
          id,
          teacher_id,
          year,
          rating,
          notes,
          file_path,
          status,
          admin_notes,
          coi_vs_proficient,
          coi_vs_highly_proficient,
          coi_vs_distinguished,
          ncoi_vs_proficient,
          ncoi_vs_highly_proficient,
          ncoi_vs_distinguished,
          coi_outstanding_proficient,
          coi_outstanding_highly_proficient,
          coi_outstanding_distinguished,
          ncoi_outstanding_proficient,
          ncoi_outstanding_highly_proficient,
          ncoi_outstanding_distinguished,
          created_at,
          created_at AS updated_at
        FROM ipcrf
        WHERE teacher_id = $1
        ORDER BY year DESC, created_at DESC;
      `,
      [numericTeacherId]
    )
  ]);

  const responseTeacher = teacher.get({ plain: true });
  const responseAssignment = assignment ? assignment.get({ plain: true }) : null;
  const ipcrfRecords = Array.isArray(ipcrfResult?.rows) ? ipcrfResult.rows : [];

  return {
    teacher: responseTeacher,
    assignment: responseAssignment,
    education: serializeRecords(educationRecords),
    eligibility: serializeRecords(eligibilityRecords),
    training: serializeRecords(trainingRecords),
    experience: serializeRecords(experienceRecords),
    achievements: serializeRecords(achievementRecords),
    ipcrf: ipcrfRecords
  };
};
