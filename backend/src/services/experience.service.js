const { TeacherExperience, User } = require("../models");
const { calculateYears } = require("../models/teacherexperience");

const STATUS_IMMUTABLE = "Approved";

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
    documentType: body.documentType,
    employerName: body.employerName,
    positionTitle: body.positionTitle,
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
  const plain = record.get({ plain: true });
  const years = calculateYears(plain.startDate, plain.endDate, plain.isCurrent);
  return {
    ...plain,
    yearsOfExperience: years
  };
}

exports.listTeacherExperiences = async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "teacher")) return;

  try {
    const payload = normalizePayload(req.body, req.user.id);
    const record = await TeacherExperience.create({
      ...payload,
      status: "Pending"
    });

    res.status(201).json(formatRecord(record));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateExperience = async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;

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
    res.status(500).json({ message: error.message });
  }
};

exports.adminListExperiences = async (req, res) => {
  if (!requireRole(req, res, "admin")) return;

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
  if (!requireRole(req, res, "admin")) return;

  try {
    const record = await TeacherExperience.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Experience record not found" });
    }

    const { status, reviewerComments } = req.body;

    await record.update({
      status,
      reviewerComments: reviewerComments || null
    });

    res.json(formatRecord(record));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
