const { Achievement, AchievementFile, User, Sequelize } = require("../models");
const { Op } = Sequelize;

function assertOwnership(req, achievement) {
  if (req.user.role === "teacher" && achievement.teacherId !== req.user.id) {
    const err = new Error("Forbidden");
    err.status = 403;
    throw err;
  }
}

exports.createAchievement = async (req, res) => {
  try {
    const payload = {
      ...req.body,
      teacherId: req.user.id
    };

    if (payload.category !== "Training/Seminar") {
      payload.trainingHours = null;
      payload.issuingOrganization = null;
    }

    const achievement = await Achievement.create(payload);
    res.status(201).json(achievement);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
};

exports.listTeacherAchievements = async (req, res) => {
  const achievements = await Achievement.findAll({
    where: { teacherId: req.user.id },
    include: [{ model: AchievementFile, as: "files" }],
    order: [["createdAt", "DESC"]]
  });

  res.json(achievements);
};

exports.getAchievementById = async (req, res) => {
  const achievement = await Achievement.findByPk(req.params.id, {
    include: [
      { model: AchievementFile, as: "files" },
      { model: User, as: "teacher", attributes: ["id", "email"] }
    ]
  });

  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  if (req.user.role === "teacher" && achievement.teacherId !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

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

    const updates = { ...req.body };
    delete updates.status;
    if (updates.category && updates.category !== "Training/Seminar") {
      updates.trainingHours = null;
      updates.issuingOrganization = null;
    }

    await achievement.update({
      ...updates,
      status: "Pending",
      reviewerComments: null,
      verifiedBy: null,
      dateVerified: null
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
  res.status(204).send();
};

exports.uploadEvidence = async (req, res) => {
  const achievement = await Achievement.findByPk(req.params.id);
  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  assertOwnership(req, achievement);

  if (achievement.status !== "Rejected") {
    const existingCount = await AchievementFile.count({ where: { achievementId: achievement.id } });
    if (existingCount > 0) {
      return res.status(400).json({ message: "Evidence uploads are locked while the achievement is under review" });
    }
  }

  if (!req.files || !req.files.length) {
    return res.status(400).json({ message: "No files uploaded" });
  }

  const mapped = req.files.map((file) => ({
    achievementId: achievement.id,
    fileUrl: file.path.replace(/\\/g, "/"),
    fileName: file.originalname,
    fileType: file.mimetype
  }));

  const created = await AchievementFile.bulkCreate(mapped, { returning: true });
  res.status(201).json(created);
};

exports.listPendingAchievements = async (req, res) => {
  const { teacherId, category, level, domain, status, dateFrom, dateTo } = req.query;

  const where = {};

  if (teacherId) where.teacherId = teacherId;
  if (category) where.category = category;
  if (level) where.level = level;
  if (domain) where.ppstDomain = domain;
  if (status) {
    const statuses = status.split(",").filter(Boolean);
    if (statuses.length) where.status = { [Op.in]: statuses };
  } else {
    where.status = { [Op.in]: ["Pending", "Returned"] };
  }

  if (dateFrom || dateTo) {
    where.dateOfAchievement = {};
    if (dateFrom) where.dateOfAchievement[Op.gte] = dateFrom;
    if (dateTo) where.dateOfAchievement[Op.lte] = dateTo;
  }

  const achievements = await Achievement.findAll({
    where,
    include: [
      { model: User, as: "teacher", attributes: ["id", "email"] },
      { model: AchievementFile, as: "files" }
    ],
    order: [["createdAt", "DESC"]]
  });

  res.json(achievements);
};

exports.reviewAchievement = async (req, res) => {
  const { status, reviewer_comments } = req.body;
  const achievement = await Achievement.findByPk(req.params.id);

  if (!achievement) {
    return res.status(404).json({ message: "Achievement not found" });
  }

  achievement.status = status;
  achievement.reviewerComments = reviewer_comments || null;

  if (status === "Approved") {
    achievement.verifiedBy = req.user.email;
    achievement.dateVerified = new Date();
  } else {
    achievement.verifiedBy = null;
    achievement.dateVerified = null;
  }

  await achievement.save();
  res.json(achievement);
};
