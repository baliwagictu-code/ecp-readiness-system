const { TeacherEducation, User } = require("../models");
const documentActionLogService = require("./documentactionlogs.service");

const STATUS_OPTIONS = {
  pending: "Pending",
  returned: "Returned",
  approved: "Approved",
  rejected: "Rejected"
};

function normalizeStatusValue(value) {
  if (!value) return value;
  const normalized = STATUS_OPTIONS[String(value).trim().toLowerCase()];
  return normalized || value;
}

function requireRoles(req, res, ...roles) {
  const allowed = roles.flat();
  if (!allowed.includes(req.user?.role)) {
    res.status(403).json({ message: "Forbidden" });
    return false;
  }
  return true;
}

function normalizePayload(body, teacherId) {
  const payload = {
    teacherId,
    level: body.level,
    degreeTitle: body.degreeTitle,
    majorSpecialization: body.majorSpecialization || null,
    school: body.school,
    isCompleted: body.isCompleted,
    evidenceLink: body.evidenceLink,
    reviewerComments: null
  };

  if (body.isCompleted) {
    const yearValue = body.yearGraduated;
    const parsedYear = yearValue !== null && yearValue !== undefined && yearValue !== ""
      ? Number(yearValue)
      : null;
    payload.yearGraduated = Number.isNaN(parsedYear) ? null : parsedYear;
    payload.unitsEarned = null;
    payload.lastTermAttended = body.lastTermAttended || null;
  } else {
    payload.yearGraduated = null;
    const unitsValue = body.unitsEarned;
    const parsedUnits = unitsValue !== null && unitsValue !== undefined && unitsValue !== ""
      ? Number(unitsValue)
      : null;
    payload.unitsEarned = Number.isNaN(parsedUnits) ? null : parsedUnits;
    payload.lastTermAttended = body.lastTermAttended || null;
  }

  return payload;
}

exports.listTeacherEducation = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const records = await TeacherEducation.findAll({
      where: { teacherId: req.user.id },
      order: [["createdAt", "DESC"]]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createEducation = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const payload = normalizePayload(req.body, req.user.id);
    const record = await TeacherEducation.create({
      ...payload,
      status: "Pending"
    });

    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateEducation = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherEducation.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Education record not found" });
    }

    if (record.status === "Approved") {
      return res.status(400).json({ message: "Approved records cannot be modified" });
    }

    const payload = normalizePayload(req.body, req.user.id);

    await record.update({
      ...payload,
      status: "Pending",
      reviewerComments: null
    });

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.adminListEducation = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const records = await TeacherEducation.findAll({
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.adminReviewEducation = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const record = await TeacherEducation.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Education record not found" });
    }

    const { reviewerComments } = req.body;
    const status = normalizeStatusValue(req.body.status);

    await record.update({
      status,
      reviewerComments: reviewerComments || null
    });

    try {
      await documentActionLogService.createLog({
        teacherId: record.teacherId,
        actorId: req.user.id,
        actorRole: req.user.role,
        section: "education",
        action: status.toLowerCase(),
        details: reviewerComments ? `Status set to ${status}. Notes: ${reviewerComments}` : `Status set to ${status}`
      });
    } catch (logError) {
      console.error("education review log error:", logError);
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteEducation = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherEducation.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Education record not found" });
    }

    if (record.status !== "Rejected") {
      return res.status(400).json({ message: "Only rejected records can be deleted" });
    }

    await record.destroy();

    try {
      await documentActionLogService.createLog({
        teacherId: req.user.id,
        actorId: req.user.id,
        actorRole: req.user.role,
        section: "education",
        action: "deleted",
        details: `Deleted rejected education record ${record.id}`
      });
    } catch (logError) {
      console.error("education delete log error:", logError);
    }

    res.json({ message: "Education record deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
