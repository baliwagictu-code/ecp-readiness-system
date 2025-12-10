const { DocumentActionLog, DocumentAssignment, User } = require("../models");

exports.createLog = async ({
  teacherId,
  actorId,
  actorRole,
  section,
  action,
  details
}) => {
  if (!teacherId || !actorId || !actorRole || !section || !action) {
    const err = new Error("Missing required log fields");
    err.status = 400;
    throw err;
  }

  await DocumentActionLog.create({
    teacherId,
    actorId,
    actorRole,
    section,
    action,
    details: details || null
  });
};

exports.listLogsForTeacher = async ({ teacherId, section }) => {
  if (!teacherId) {
    const err = new Error("teacherId is required");
    err.status = 400;
    throw err;
  }

  const where = { teacherId };
  if (section) {
    where.section = section;
  }

  const logs = await DocumentActionLog.findAll({
    where,
    include: [
      {
        model: User,
        as: "actor",
        attributes: ["id", "email", "roleId"]
      }
    ],
    order: [["createdAt", "DESC"]]
  });

  return logs;
};

exports.canActorViewLogs = async ({ teacherId, actor }) => {
  if (actor.role === "admin") {
    return true;
  }

  if (actor.role === "teacher") {
    return actor.id === teacherId;
  }

  if (actor.role === "assessor") {
    const assignment = await DocumentAssignment.findOne({
      where: {
        teacherId,
        assessorId: actor.id
      }
    });

    return Boolean(assignment);
  }

  return false;
};
