const { TeacherEligibility, User } = require("../models");
const { REQUIRED_LICENSE_TYPES } = require("../validators/eligibility.validators");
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
    eligibilityType: body.eligibilityType,
    prcLicenseNumber: REQUIRED_LICENSE_TYPES.has(body.eligibilityType) ? body.prcLicenseNumber : (body.prcLicenseNumber || null),
    examinationDate: body.examinationDate,
    rating: body.rating || null,
    evidenceLink: body.evidenceLink,
    reviewerComments: null
  };
}

exports.listTeacherEligibility = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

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
  if (!requireRoles(req, res, "teacher")) return;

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
  if (!requireRoles(req, res, "teacher")) return;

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

exports.adminListEligibility = async (req, res) => {
  if (!requireRoles(req, res, "admin", "assessor")) return;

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
  if (!requireRoles(req, res, "admin", "assessor")) return;

  try {
    const record = await TeacherEligibility.findByPk(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Eligibility record not found" });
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
        section: "eligibility",
        action: status.toLowerCase(),
        details: reviewerComments ? `Status set to ${status}. Notes: ${reviewerComments}` : `Status set to ${status}`
      });
    } catch (logError) {
      console.error("eligibility review log error:", logError);
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteEligibility = async (req, res) => {
  if (!requireRoles(req, res, "teacher")) return;

  try {
    const record = await TeacherEligibility.findByPk(req.params.id);

    if (!record || record.teacherId !== req.user.id) {
      return res.status(404).json({ message: "Eligibility record not found" });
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
        section: "eligibility",
        action: "deleted",
        details: `Deleted rejected eligibility record ${record.id}`
      });
    } catch (logError) {
      console.error("eligibility delete log error:", logError);
    }

    res.json({ message: "Eligibility record deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
