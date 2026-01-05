const { Op } = require("sequelize");
const {
  sequelize,
  Announcement,
  AnnouncementApplication,
  Position,
  User
} = require("../models");

function requireRoles(req, res, ...roles) {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403).json({ message: "Forbidden" });
    return false;
  }
  return true;
}

async function refreshExpiredAnnouncements(transaction) {
  const now = new Date();

  await Announcement.update(
    {
      status: "closed",
      closedAt: sequelize.fn("NOW")
    },
    {
      where: {
        status: "open",
        deadline: { [Op.lt]: now }
      },
      transaction
    }
  );
}

async function ensurePosition(positionId) {
  const position = await Position.findOne({ where: { id: positionId, isActive: true } });
  if (!position) {
    const error = new Error("Position not found or inactive");
    error.status = 404;
    throw error;
  }
  return position;
}

function normalizePayload(body) {
  const payload = {
    positionId: Number(body.positionId),
    level: body.level,
    school: body.school,
    deadline: body.deadline ? new Date(body.deadline) : null,
    vacancies: Number(body.vacancies) || 1,
    description: body.description || null,
    attachmentUrl: body.attachmentUrl || null
  };

  if (!payload.positionId || Number.isNaN(payload.positionId)) {
    const error = new Error("positionId is required");
    error.status = 400;
    throw error;
  }

  if (!payload.level) {
    const error = new Error("level is required");
    error.status = 400;
    throw error;
  }

  if (!payload.school) {
    const error = new Error("school is required");
    error.status = 400;
    throw error;
  }

  if (!payload.deadline || Number.isNaN(payload.deadline.getTime())) {
    const error = new Error("deadline is invalid");
    error.status = 400;
    throw error;
  }

  if (payload.deadline.getTime() <= Date.now()) {
    const error = new Error("Deadline must be in the future");
    error.status = 400;
    throw error;
  }

  if (payload.vacancies < 1) {
    const error = new Error("Vacancies must be at least 1");
    error.status = 400;
    throw error;
  }

  return payload;
}

function serializeAnnouncement(announcement) {
  const plain = typeof announcement.get === "function" ? announcement.get({ plain: true }) : announcement;

  const applications = Array.isArray(plain.applications) ? plain.applications : [];
  const submittedCount = applications.length;
  const acceptedCount = applications.filter((application) => application.status === "accepted").length;

  return {
    ...plain,
    applications: undefined,
    submittedCount,
    acceptedCount
  };
}

exports.listAnnouncements = async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  if (!isAdmin && req.user?.role !== "teacher" && req.user?.role !== "assessor") {
    return res.status(403).json({ message: "Forbidden" });
  }

  try {
    await refreshExpiredAnnouncements();

    const {
      status,
      level,
      positionId,
      school,
      includeClosed,
      search
    } = req.query || {};

    const where = {};

    if (status) {
      where.status = status;
    }

    if (!isAdmin) {
      where.status = where.status ? where.status : { [Op.not]: "archived" };
      if (!includeClosed) {
        where.status = where.status || "open";
      }
    }

    if (level) {
      where.level = level;
    }

    if (positionId) {
      where.positionId = Number(positionId);
    }

    if (school) {
      where.school = { [Op.iLike]: `%${school}%` };
    }

    const announcements = await Announcement.findAll({
      where,
      include: [
        {
          model: Position,
          as: "position"
        },
        {
          model: AnnouncementApplication,
          as: "applications",
          attributes: ["id", "status"]
        }
      ],
      order: [
        ["status", "ASC"],
        ["deadline", "ASC"],
        ["createdAt", "DESC"]
      ]
    });

    const data = announcements
      .map(serializeAnnouncement)
      .filter((item) => {
        if (!search) return true;
        const query = search.toLowerCase();
        const haystack = [
          item.school,
          item.position?.title,
          item.position?.code,
          item.level
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });

    res.json(data);
  } catch (error) {
    console.error("list announcements error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to list announcements" });
  }
};

exports.createAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin")) return;

  try {
    const payload = normalizePayload(req.body || {});
    const position = await ensurePosition(payload.positionId);

    const announcement = await Announcement.create({
      ...payload,
      status: "open",
      createdBy: req.user.id,
      updatedBy: req.user.id
    });

    const created = await Announcement.findByPk(announcement.id, {
      include: [
        { model: Position, as: "position" }
      ]
    });

    res.status(201).json(serializeAnnouncement(created));
  } catch (error) {
    console.error("create announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to create announcement" });
  }
};

exports.updateAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin")) return;

  try {
    const { id } = req.params;
    const announcement = await Announcement.findByPk(id);

    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    const payload = normalizePayload(req.body || {});

    if (announcement.lockedAt) {
      if (announcement.positionId !== payload.positionId || announcement.level !== payload.level) {
        return res.status(400).json({ message: "Position and level cannot be edited after applications exist" });
      }
    }

    await ensurePosition(payload.positionId);

    if (announcement.status === "archived") {
      return res.status(400).json({ message: "Archived announcements cannot be edited" });
    }

    if (announcement.status === "closed" && payload.deadline && payload.deadline > new Date()) {
      announcement.status = "open";
      announcement.closedAt = null;
    }

    await announcement.update({
      ...payload,
      updatedBy: req.user.id
    });

    const updated = await Announcement.findByPk(id, {
      include: [
        { model: Position, as: "position" },
        { model: AnnouncementApplication, as: "applications", attributes: ["id", "status"] }
      ]
    });

    res.json(serializeAnnouncement(updated));
  } catch (error) {
    console.error("update announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to update announcement" });
  }
};

exports.getAnnouncement = async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  if (!isAdmin && req.user?.role !== "teacher" && req.user?.role !== "assessor") {
    return res.status(403).json({ message: "Forbidden" });
  }

  try {
    await refreshExpiredAnnouncements();

    const { id } = req.params;
    const announcement = await Announcement.findByPk(id, {
      include: [
        { model: Position, as: "position" },
        {
          model: AnnouncementApplication,
          as: "applications",
          include: isAdmin
            ? [
                {
                  model: User,
                  as: "teacher",
                  attributes: ["id", "email"]
                }
              ]
            : [],
          order: [["submittedAt", "ASC"]]
        }
      ]
    });

    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    const serialized = serializeAnnouncement(announcement);
    if (!isAdmin) {
      serialized.applications = undefined;
    }

    res.json(serialized);
  } catch (error) {
    console.error("get announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load announcement" });
  }
};

exports.archiveAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin")) return;

  try {
    const { id } = req.params;
    const announcement = await Announcement.findByPk(id);

    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    if (announcement.status === "archived") {
      return res.status(400).json({ message: "Announcement already archived" });
    }

    await announcement.update({
      status: "archived",
      archivedAt: new Date(),
      updatedBy: req.user.id
    });

    res.json({ message: "Announcement archived" });
  } catch (error) {
    console.error("archive announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to archive announcement" });
  }
};

exports.reopenAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin")) return;

  try {
    const { id } = req.params;
    const announcement = await Announcement.findByPk(id);

    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    if (announcement.status !== "closed") {
      return res.status(400).json({ message: "Only closed announcements can be reopened" });
    }

    if (announcement.deadline && announcement.deadline < new Date()) {
      return res.status(400).json({ message: "Cannot reopen. Deadline already passed." });
    }

    await announcement.update({
      status: "open",
      closedAt: null,
      updatedBy: req.user.id
    });

    res.json({ message: "Announcement reopened" });
  } catch (error) {
    console.error("reopen announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to reopen announcement" });
  }
};

exports.closeAnnouncement = async (req, res) => {
  if (!requireRoles(req, res, "admin")) return;

  try {
    const { id } = req.params;
    const announcement = await Announcement.findByPk(id);

    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    if (announcement.status === "closed") {
      return res.status(400).json({ message: "Announcement already closed" });
    }

    await announcement.update({
      status: "closed",
      closedAt: new Date(),
      updatedBy: req.user.id
    });

    res.json({ message: "Announcement closed" });
  } catch (error) {
    console.error("close announcement error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to close announcement" });
  }
};

exports.refreshExpiredAnnouncements = refreshExpiredAnnouncements;
