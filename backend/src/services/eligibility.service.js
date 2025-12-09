const { TeacherEligibility, User } = require("../models");
const { REQUIRED_LICENSE_TYPES } = require("../validators/eligibility.validators");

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
    eligibilityType: body.eligibilityType,
    prcLicenseNumber: REQUIRED_LICENSE_TYPES.has(body.eligibilityType) ? body.prcLicenseNumber : (body.prcLicenseNumber || null),
    examinationDate: body.examinationDate,
    rating: body.rating || null,
    evidenceLink: body.evidenceLink,
    reviewerComments: null
  };
}

exports.listTeacherEligibility = async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;

  try {
    const records = await TeacherEligibility.findAll({
      where: { teacherId: req.user.id },
      order: [["createdAt", "DESC"]]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createEligibility = async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;

  try {
    const payload = normalizePayload(req.body, req.user.id);
    const record = await TeacherEligibility.create({
      ...payload,
      status: "Pending"
    });

    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateEligibility = async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;

  try {
    const record = await TeacherEligibility.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Eligibility record not found" });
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

exports.adminListEligibility = async (_req, res) => {
  try {
    const records = await TeacherEligibility.findAll({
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

exports.adminReviewEligibility = async (req, res) => {
  try {
    const record = await TeacherEligibility.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Eligibility record not found" });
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
