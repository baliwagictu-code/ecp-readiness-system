const Joi = require("joi");
const {
  CATEGORIES,
  LEVELS,
  ROLES,
  STATUSES,
  QUARTERS,
  PPST_DOMAINS
} = require("../models/achievement");

const baseFields = {
  title: Joi.string().max(255).required(),
  category: Joi.string().valid(...CATEGORIES).required(),
  level: Joi.string().valid(...LEVELS).required(),
  role: Joi.string().valid(...ROLES).required(),
  dateOfAchievement: Joi.date().required(),
  schoolYear: Joi.string().max(20).required(),
  quarter: Joi.string().valid(...QUARTERS).allow(null, ""),
  shortDescription: Joi.string().max(255).required(),
  detailedNarrative: Joi.string().required(),
  ppstDomain: Joi.string().valid(...PPST_DOMAINS).required(),
  ppstIndicator: Joi.string().allow(null, ""),
  trainingHours: Joi.number().integer().min(1).allow(null),
  issuingOrganization: Joi.string().max(255).allow(null, "")
};

const withTrainingGuard = (schema) =>
  schema.custom((value, helpers) => {
    if (value.category === "Training/Seminar") {
      if (!value.trainingHours || !value.issuingOrganization) {
        return helpers.error("any.custom", {
          message: "Training hours and issuing organization are required for training/seminar"
        });
      }
    } else {
      value.trainingHours = null;
      value.issuingOrganization = null;
    }
    return value;
  }, "Training requirements");

exports.createAchievementSchema = withTrainingGuard(
  Joi.object({
    ...baseFields
  })
);

exports.updateAchievementSchema = withTrainingGuard(
  Joi.object({
    ...baseFields
  })
);

exports.reviewSchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewer_comments: Joi.string().allow("", null)
});

exports.filterSchema = Joi.object({
  teacherId: Joi.number().integer().optional(),
  category: Joi.string().valid(...CATEGORIES).optional(),
  level: Joi.string().valid(...LEVELS).optional(),
  domain: Joi.string().valid(...PPST_DOMAINS).optional(),
  status: Joi.string().optional(),
  dateFrom: Joi.date().optional(),
  dateTo: Joi.date().optional()
});

exports.STATUSES = STATUSES;
exports.CATEGORIES = CATEGORIES;
exports.LEVELS = LEVELS;
exports.ROLES = ROLES;
exports.QUARTERS = QUARTERS;
exports.PPST_DOMAINS = PPST_DOMAINS;
