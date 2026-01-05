const { TeacherTraining, User } = require("../models");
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
  return {
    teacherId,
    title: body.title,
    provider: body.provider,
    startDate: body.startDate,
    endDate: body.endDate,
    hours: Number(body.hours),
    trainingType: body.trainingType || null,
    level: body.level || null,
    modality: body.modality || null,
    evidenceLink: body.evidenceLink,
    reviewerComments: null
  };
}

exports.listTeacherTrainings = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const records = await TeacherTraining.findAll({
      where: { teacherId: req.user.id },
      order: [["createdAt", "DESC"]]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createTraining = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const payload = normalizePayload(req.body, req.user.id);
    const record = await TeacherTraining.create({
      ...payload,
      status: "Pending"
    });

    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTraining = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherTraining.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Training record not found" });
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

exports.adminListTrainings = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const records = await TeacherTraining.findAll({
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

exports.adminReviewTraining = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const record = await TeacherTraining.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Training record not found" });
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
        section: "training",
        action: status.toLowerCase(),
        details: reviewerComments ? `Status set to ${status}. Notes: ${reviewerComments}` : `Status set to ${status}`
      });
    } catch (logError) {
      console.error("training review log error:", logError);
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteTraining = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherTraining.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Training record not found" });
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
        section: "training",
        action: "deleted",
        details: `Deleted rejected training record ${record.id}`
      });
    } catch (logError) {
      console.error("training delete log error:", logError);
    }

    res.json({ message: "Training record deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
