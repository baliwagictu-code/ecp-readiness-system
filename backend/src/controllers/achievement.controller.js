const { Achievement, User, Sequelize } = require("../models");
const { Op } = Sequelize;
const documentActionLogService = require("../services/documentactionlogs.service");

const STATUS_OPTIONS = {
  pending: "Pending",
  returned: "Returned",
  approved: "Approved",
  rejected: "Rejected"
};

const OTHER_CATEGORY = "Others (Specify)";

function normalizeStatusValue(value) {
  if (!value) return value;
  const normalized = STATUS_OPTIONS[String(value).trim().toLowerCase()];
  return normalized || value;
}

function assertOwnership(req, achievement) {
  if (req.user.role === "teacher" && achievement.teacherId !== req.user.id) {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }
}

function normalizePayload(body, teacherId) {
  const payload = {
    ...body,
    teacherId
  };

  if (payload.category !== OTHER_CATEGORY) {
    payload.otherCategoryDetail = null;
  }

  if (payload.year != null) {
    payload.year = Number(payload.year);
  }

  return payload;
}

exports.createAchievement = async (req, res) => {
  try {
    const payload = normalizePayload(req.body, req.user.id);
    const achievement = await Achievement.create(payload);
    res.status(201).json(achievement);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
};

exports.listTeacherAchievements = async (req, res) => {
  const achievements = await Achievement.findAll({
    where: { teacherId: req.user.id },
    order: [["createdAt", "DESC"]]
  });

  res.json(achievements);
};

exports.getAchievementById = async (req, res) => {
  const achievement = await Achievement.findByPk(req.params.id, {
    include: [{ model: User, as: "teacher", attributes: ["id", "email"] }]
  });

  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  assertOwnership(req, achievement);

  res.json(achievement);
};

exports.updateAchievement = async (req, res) => {
  try {
    const achievement = await Achievement.findByPk(req.params.id);
    if (!achievement) {
      return res.status(404).json({ message: "Achievement not found" });
    }

    assertOwnership(req, achievement);

    if (achievement.status !== "Rejected") {
      return res.status(400).json({ message: "Only rejected achievements can be edited" });
    }

    const updates = normalizePayload(req.body, achievement.teacherId);
    delete updates.teacherId;

    await achievement.update({
      ...updates,
      status: "Pending",
      reviewerComments: null
    });

    res.json(achievement);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
};

exports.deleteAchievement = async (req, res) => {
  const achievement = await Achievement.findByPk(req.params.id);
  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  assertOwnership(req, achievement);

  if (achievement.status !== "Rejected") {
    return res.status(400).json({ message: "Only rejected achievements can be deleted" });
  }

  await achievement.destroy();

  try {
    await documentActionLogService.createLog({
      teacherId: req.user.id,
      actorId: req.user.id,
      actorRole: req.user.role,
      section: "achievements",
      action: "deleted",
      details: `Deleted rejected achievement ${achievement.id}`
    });
  } catch (logError) {
    console.error("achievement delete log error:", logError);
  }

  res.status(204).send();
};

exports.listPendingAchievements = async (req, res) => {
  const { teacherId, category, level, status, year } = req.query;

  const where = {};

  if (teacherId) where.teacherId = teacherId;
  if (category) where.category = category;
  if (level) where.level = level;
  if (year) {
    const numericYear = Number(year);
    if (!Number.isNaN(numericYear)) {
      where.year = numericYear;
    }
  }

  if (status) {
    const statuses = status.split(",").filter(Boolean);
    if (statuses.length) {
      where.status = { [Op.in]: statuses };
    }
  } else {
    where.status = { [Op.in]: ["Pending", "Returned"] };
  }

  const achievements = await Achievement.findAll({
    where,
    include: [{ model: User, as: "teacher", attributes: ["id", "email"] }],
    order: [["createdAt", "DESC"]]
  });

  res.json(achievements);
};

exports.reviewAchievement = async (req, res) => {
  const { reviewer_comments } = req.body;
  const status = normalizeStatusValue(req.body.status);
  const achievement = await Achievement.findByPk(req.params.id);

  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  achievement.status = status;
  achievement.reviewerComments = reviewer_comments || null;

  await achievement.save();

  try {
    await documentActionLogService.createLog({
      teacherId: achievement.teacherId,
      actorId: req.user.id,
      actorRole: req.user.role,
      section: "achievements",
      action: (status || "reviewed").toLowerCase(),
      details: reviewer_comments ? `Status set to ${status}. Notes: ${reviewer_comments}` : `Status set to ${status}`
    });
  } catch (logError) {
    console.error("achievement review log error:", logError);
  }

  res.json(achievement);
};
