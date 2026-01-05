const { TeacherExperience, User } = require("../models");
const { calculateYears } = require("../models/teacherexperience");
const {
  resolvePosition,
  attachPositionMeta
} = require("../constants/positionTitles");
const documentActionLogService = require("./documentactionlogs.service");

const STATUS_OPTIONS = {
  pending: "Pending",
  returned: "Returned",
  approved: "Approved",
  rejected: "Rejected"
};

const STATUS_IMMUTABLE = "Approved";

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

function resolvePositionOrThrow(body) {
  const position = resolvePosition({ code: body.positionCode, label: body.positionTitle });
  if (position) {
    return position;
  }

  const err = new Error("Invalid or missing position code");
  err.status = 400;
  throw err;
}

function normalizePayload(body, teacherId) {
  const position = resolvePositionOrThrow(body);

  return {
    teacherId,
    documentType: body.documentType,
    employerName: body.employerName,
    positionTitle: position.label,
    experienceType: body.experienceType,
    startDate: body.startDate,
    endDate: body.isCurrent ? null : body.endDate || null,
    isCurrent: Boolean(body.isCurrent),
    evidenceLink: body.evidenceLink,
    reviewerComments: null
  };
}

function formatRecord(record) {
  if (!record) return null;
  const plain = attachPositionMeta(record.get({ plain: true }));
  const years = calculateYears(plain.startDate, plain.endDate, plain.isCurrent);
  return {
    ...plain,
    yearsOfExperience: years
  };
}

exports.listTeacherExperiences = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const records = await TeacherExperience.findAll({
      where: { teacherId: req.user.id },
      order: [["startDate", "DESC"]]
    });

    res.json(records.map(formatRecord));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createExperience = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const payload = normalizePayload(req.body, req.user.id);
    const record = await TeacherExperience.create({
      ...payload,
      status: "Pending"
    });

    res.status(201).json(formatRecord(record));
  } catch (error) {
    const status = error.status || 500;
    const message = error.status ? error.message : "Failed to create experience record";
    res.status(status).json({ message });
  }
};

exports.updateExperience = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherExperience.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Experience record not found" });
    }

    if (record.status === STATUS_IMMUTABLE) {
      return res.status(400).json({ message: "Approved records cannot be modified" });
    }

    const payload = normalizePayload(req.body, req.user.id);
    await record.update({
      ...payload,
      status: "Pending",
      reviewerComments: null
    });

    res.json(formatRecord(record));
  } catch (error) {
    const status = error.status || 500;
    const message = error.status ? error.message : "Failed to update experience record";
    res.status(status).json({ message });
  }
};

exports.adminListExperiences = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const records = await TeacherExperience.findAll({
      include: [
        {
          model: User,
          as: "teacher",
          attributes: ["id", "email"]
        }
      ],
      order: [["startDate", "DESC"]]
    });

    res.json(records.map(formatRecord));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.adminReviewExperience = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const record = await TeacherExperience.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Experience record not found" });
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
        section: "experience",
        action: status.toLowerCase(),
        details: reviewerComments ? `Status set to ${status}. Notes: ${reviewerComments}` : `Status set to ${status}`
      });
    } catch (logError) {
      console.error("experience review log error:", logError);
    }

    res.json(formatRecord(record));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteExperience = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherExperience.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Experience record not found" });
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
        section: "experience",
        action: "deleted",
        details: `Deleted rejected experience record ${record.id}`
      });
    } catch (logError) {
      console.error("experience delete log error:", logError);
    }

    res.json({ message: "Experience record deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
