const { TeacherEducation, User } = require("../models");

function requireRole(req, res, role) {
  if (req.user?.role !== role) {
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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "teacher")) return;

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
  if (!requireRole(req, res, "admin")) return;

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
  if (!requireRole(req, res, "admin")) return;

  try {
    const record = await TeacherEducation.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Education record not found" });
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
