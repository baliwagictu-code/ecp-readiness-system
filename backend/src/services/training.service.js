const { TeacherTraining, User } = require("../models");

function requireRole(req, res, role) {
  if (req.user?.role !== role) {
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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "admin")) return;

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
  if (!requireRole(req, res, "admin")) return;

  try {
    const record = await TeacherTraining.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Training record not found" });
    }

    const { status, reviewerComments } = req.body;

    await record.update({
      status,
      reviewerComments: reviewerComments || null
    });

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
