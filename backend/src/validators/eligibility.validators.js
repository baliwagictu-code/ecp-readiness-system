const Joi = require("joi");
const { TYPES, STATUSES } = require("../models/teachereligibility");

const REQUIRED_LICENSE_TYPES = new Set(["LET", "RA 1080"]);

const baseSchema = {
  eligibilityType: Joi.string().valid(...TYPES).required(),
  prcLicenseNumber: Joi.when("eligibilityType", {
    is: Joi.valid(...Array.from(REQUIRED_LICENSE_TYPES)),
    then: Joi.string().trim().required(),
    otherwise: Joi.string().allow(null, "")
  }),
  examinationDate: Joi.date().iso().required(),
  rating: Joi.string().allow(null, ""),
  evidenceLink: Joi.string().uri().required()
};

const createEligibilitySchema = Joi.object(baseSchema);
const updateEligibilitySchema = Joi.object(baseSchema).min(1);

const reviewEligibilitySchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewerComments: Joi.string().allow(null, "")
});

module.exports = {
  createEligibilitySchema,
  updateEligibilitySchema,
  reviewEligibilitySchema,
  REQUIRED_LICENSE_TYPES
};
